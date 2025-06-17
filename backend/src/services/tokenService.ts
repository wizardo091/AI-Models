import { BigNumber, ethers } from "ethers";
import uniswapFactory from "@uniswap/v2-periphery/build/IUniswapV2Factory.json";
import uniswapRouter from "@uniswap/v2-periphery/build/IUniswapV2Router02.json";
import uniswapPair from "@uniswap/v2-periphery/build/IUniswapV2Pair.json";
import { TokenInfo, ContractTokenInfo } from "../types/token";
import logger from "../config/logger";
import { getBlockNumber, axiosInstance } from "../utils/GetBlockNumber";
import BONDING_ABI from "../abi/Bonding.json";
import FERC20_ABI from "../abi/FERC20.json";
import FFACTORY_ABI from "../abi/FFactory.json";
import FPAIR_ABI from "../abi/FPair.json";
import Token from "../models/Token";

class TokenService {
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private contract: ethers.Contract | null = null;
  private cachedTokens: TokenInfo[] | null = null;
  private lastFetchTime: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private isFetchingTokens: boolean = false;
  private knownTokenAddresses: Set<string> = new Set();
  private lastProcessedIndex: number = 0;
  private providerLastInitializedTime: number = 0;
  private readonly PROVIDER_REFRESH_INTERVAL = 30 * 60 * 1000; // 30 minutes
  private updateInterval: NodeJS.Timeout | null = null;
  private lastUpdateTime: number = 0;
  private readonly UPDATE_INTERVAL = 60 * 1000; // 1 minute

  constructor() {
    this.cachedTokens = [];
    this.lastFetchTime = 0;
    this.knownTokenAddresses = new Set();
    this.lastProcessedIndex = 0;
    this.providerLastInitializedTime = 0;

    // Set up periodic provider refresh
    setInterval(() => {
      this.refreshProvider();
    }, this.PROVIDER_REFRESH_INTERVAL);

    // Start the update interval
    this.startUpdateInterval();
  }

  private startUpdateInterval() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    this.updateInterval = setInterval(async () => {
      if (
        !this.isFetchingTokens &&
        Date.now() - this.lastUpdateTime >= this.UPDATE_INTERVAL
      ) {
        await this.updateTokenDetailsInBackground();
      }
    }, this.UPDATE_INTERVAL);
  }

  private async updateTokenDetailsInBackground() {
    if (this.isFetchingTokens) return;

    try {
      this.isFetchingTokens = true;
      this.lastUpdateTime = Date.now();

      // Get current tokens
      const currentTokens = this.cachedTokens || [];
      if (currentTokens.length === 0) return;

      // Update a subset of tokens each time
      const batchSize = 5;
      const startIndex = this.lastProcessedIndex;
      const endIndex = Math.min(startIndex + batchSize, currentTokens.length);

      const tokensToUpdate = currentTokens.slice(startIndex, endIndex);

      // Update tokens in parallel
      const updatedTokens = await Promise.all(
        tokensToUpdate.map(async (token) => {
          try {
            const updatedToken = await this.fetchTokenDetails(
              token.contractAddress
            );
            return updatedToken || token;
          } catch (error) {
            logger.error(`Error updating token ${token.Token}:`, error);
            return token;
          }
        })
      );

      // Update the cache with new data
      if (this.cachedTokens) {
        const newTokens = [...this.cachedTokens];
        for (let i = 0; i < updatedTokens.length; i++) {
          const index = startIndex + i;
          if (index < newTokens.length) {
            newTokens[index] = updatedTokens[i];
          }
        }
        this.cachedTokens = newTokens;
      }

      // Update the last processed index
      this.lastProcessedIndex = endIndex >= currentTokens.length ? 0 : endIndex;
    } catch (error) {
      logger.error("Error in background token update:", error);
    } finally {
      this.isFetchingTokens = false;
    }
  }

  async getAllTokens(): Promise<TokenInfo[]> {
    // Return cached data if it's fresh enough
    if (
      this.cachedTokens &&
      this.cachedTokens.length > 0 &&
      Date.now() - this.lastFetchTime < this.CACHE_DURATION
    ) {
      logger.info(`Returning ${this.cachedTokens.length} cached tokens`);
      return this.cachedTokens;
    }

    // If we're already fetching, return the current cache
    if (this.isFetchingTokens) {
      logger.info("Token fetch already in progress, returning cached data");
      return this.cachedTokens || [];
    }

    // Store a copy of the current cached tokens at the start
    const previousCachedTokens = this.cachedTokens
      ? [...this.cachedTokens]
      : [];

    try {
      this.isFetchingTokens = true;
      logger.info("Starting token fetch process");

      // Create a map to store tokens by their contract address
      const previousTokenMap = new Map<string, TokenInfo>();
      previousCachedTokens.forEach((token) => {
        if (token.contractAddress && token.contractAddress.startsWith("0x")) {
          previousTokenMap.set(token.contractAddress.toLowerCase(), token);
          this.knownTokenAddresses.add(token.contractAddress);
        }
      });

      logger.info(
        `Preserved ${previousTokenMap.size} tokens with valid contract addresses`
      );

      // Initialize provider and contract with retry logic
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          logger.info(`Provider initialization attempt ${attempt + 1}`);
          await this.initializeProvider();
          if (this.provider) break;
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * (attempt + 1))
          );
        } catch (error) {
          logger.error(
            `Provider initialization error (attempt ${attempt + 1}):`,
            error
          );
          if (attempt === 2) {
            logger.error("All provider initialization attempts failed");
            if (previousCachedTokens.length > 0) {
              logger.info(
                "Returning previous cache after provider initialization failure"
              );
              return previousCachedTokens;
            }
            throw new Error("Failed to connect to blockchain");
          }
        }
      }

      // Initialize contract with retry logic
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          logger.info(`Contract initialization attempt ${attempt + 1}`);
          await this.initializeContract();
          if (this.contract) break;
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * (attempt + 1))
          );
        } catch (error) {
          logger.error(
            `Contract initialization error (attempt ${attempt + 1}):`,
            error
          );
          if (attempt === 2) {
            logger.error("All contract initialization attempts failed");
            if (previousCachedTokens.length > 0) {
              logger.info(
                "Returning previous cache after contract initialization failure"
              );
              return previousCachedTokens;
            }
            throw new Error("Failed to initialize smart contract");
          }
        }
      }

      // Get all token addresses
      const tokenAddresses = await this.discoverNewTokens();

      if (tokenAddresses.length === 0) {
        logger.warn(
          "No tokens discovered, checking if we have any known tokens"
        );
        if (this.knownTokenAddresses.size > 0) {
          logger.info(
            `Using ${this.knownTokenAddresses.size} known token addresses`
          );
          tokenAddresses.push(...Array.from(this.knownTokenAddresses));
        } else if (previousCachedTokens.length > 0) {
          logger.info("Returning previous cache after no tokens discovered");
          return previousCachedTokens;
        } else {
          logger.error("No tokens discovered and no known tokens available");
          return [];
        }
      }

      // Fetch token details in parallel with a concurrency limit
      const batchSize = 5;
      const tokens: TokenInfo[] = [];

      for (let i = 0; i < tokenAddresses.length; i += batchSize) {
        const batch = tokenAddresses.slice(i, i + batchSize);
        const batchTokens = await Promise.all(
          batch.map(async (addr) => {
            try {
              const normalizedAddr = addr.toLowerCase();
              const existingToken = previousTokenMap.get(normalizedAddr);
              if (
                existingToken &&
                existingToken.Token &&
                existingToken.MarketCap
              ) {
                logger.info(`Using cached data for token ${addr}`);
                return existingToken;
              }
              return await this.fetchTokenDetails(addr);
            } catch (error) {
              logger.error(`Error fetching details for token ${addr}:`, error);
              const existingToken = previousTokenMap.get(addr.toLowerCase());
              if (existingToken) {
                logger.info(
                  `Using cached data for token ${addr} after fetch error`
                );
                return existingToken;
              }
              return null;
            }
          })
        );

        tokens.push(...(batchTokens.filter(Boolean) as TokenInfo[]));

        // If we have some tokens but encounter an error, don't throw away what we have
        if (tokens.length > 0 && i + batchSize < tokenAddresses.length) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      // Update cache only if we found tokens
      if (tokens.length > 0) {
        logger.info(`Updating cache with ${tokens.length} tokens`);
        this.cachedTokens = tokens;
        this.lastFetchTime = Date.now();
        return tokens;
      } else if (previousCachedTokens.length > 0) {
        // If no tokens were found but we have previous cache, extend its lifetime
        logger.warn("No tokens found, extending previous cache validity");
        this.cachedTokens = previousCachedTokens;
        this.lastFetchTime = Date.now();
        return previousCachedTokens;
      } else {
        logger.error("No tokens found and no valid cache available");
        return [];
      }
    } catch (error) {
      logger.error("Error in getAllTokens:", error);
      // Always return previous cache if available, even in case of error
      if (previousCachedTokens.length > 0) {
        logger.info("Returning previous cache after error");
        this.cachedTokens = previousCachedTokens;
        this.lastFetchTime = Date.now();
        return previousCachedTokens;
      }
      return [];
    } finally {
      this.isFetchingTokens = false;
    }
  }

  // Refresh provider connection periodically to prevent staleness
  private refreshProvider() {
    try {
      logger.info("Performing periodic provider refresh");

      // Force provider reinitialization
      this.provider = null;
      this.contract = null;

      // Reinitialize provider and contract
      this.initializeProvider();
      this.initializeContract();

      logger.info("Provider and contract successfully refreshed");
    } catch (error) {
      logger.error("Error during provider refresh:", error);
    }
  }

  // Lazy initialization of provider and contract
  private initializeProvider() {
    if (
      !this.provider ||
      Date.now() - this.providerLastInitializedTime >
        this.PROVIDER_REFRESH_INTERVAL
    ) {
      const rpcUrl = process.env.RPC_URL;
      logger.info(`Initializing provider with RPC URL: ${rpcUrl}`);
      if (!rpcUrl) {
        logger.error("RPC_URL environment variable is not set");
        throw new Error("RPC_URL environment variable is not set");
      }
      try {
        this.provider = new ethers.providers.JsonRpcProvider(rpcUrl);
        this.providerLastInitializedTime = Date.now();
        logger.info("Provider initialized successfully");
      } catch (error: any) {
        logger.error("Failed to initialize provider", {
          error:
            error instanceof Error
              ? {
                  name: error.name,
                  message: error.message,
                  stack: error.stack,
                }
              : error,
          rpcUrl,
        });
        throw error;
      }
    }
    return this.provider;
  }

  private async initializeContract() {
    try {
      if (!process.env.BONDING_CONTRACT_ADDRESS) {
        throw new Error(
          "BONDING_CONTRACT_ADDRESS not set in environment variables"
        );
      }
      // Initialize provider if not already done
      if (!this.provider) {
        this.initializeProvider();
      }
      // Ensure provider is initialized
      if (!this.provider) {
        throw new Error("Failed to initialize provider");
      }
      this.contract = new ethers.Contract(
        process.env.BONDING_CONTRACT_ADDRESS,
        BONDING_ABI.abi,
        this.provider
      );
      logger.info("Contract initialized successfully");
    } catch (error: any) {
      logger.error("Error initializing contract:", error);
      throw new Error(`Failed to initialize contract: ${error.message}`);
    }
  }

  // Return the block number of the Graduated event; return 0 if not found
  private async getGraduatedEventForToken(
    tokenAddress: string
  ): Promise<number> {
    try {
      const etherscanV2Url = "https://api.etherscan.io/v2/api";
      const apiKey = process.env.BASESCAN_API_KEY;

      if (!apiKey) {
        logger.warn(
          "BaseScan API key is missing, falling back to generated block number"
        );
        return 0;
      }

      const topicForGraduatedEvent = ethers.utils.id(
        "Graduated(address,address)"
      );

      const response = await axiosInstance.get(etherscanV2Url, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "logs",
          action: "getLogs",
          address: process.env.BONDING_CONTRACT_ADDRESS,
          topic0: topicForGraduatedEvent,
          topic0_1_opr: "and",
          topic1: ethers.utils.hexZeroPad(tokenAddress, 32),
          apikey: apiKey,
        },
      });

      if (response.data?.status === "1") {
        const blockNumber = parseInt(response.data?.result[0].blockNumber);

        logger.info(
          `Found graduation event for ${tokenAddress} at block ${response.data?.result[0].blockNumber}`
        );
        return blockNumber;
      } else {
        logger.warn(
          `Unexpected response from Etherscan V2 API while fetching graduated event for ${tokenAddress}: ${JSON.stringify(
            response.data.message
          )}`
        );
        return 0;
      }
    } catch (error) {
      logger.error("Error fetching events:", error);
      return 0;
    }
  }

  private async fetchModelData(
    website: string // Hugging Face model link (e.g., https://huggingface.co/deepseek-ai/DeepSeek-R1)
  ) {
    try {
      // Extract model id from website URL
      const modelId = website.split("huggingface.co/")[1];
      if (!modelId) {
        logger.warn(`Invalid website URL: ${website}`);
        return {
          avatarUrl:
            "https://huggingface.co/front/assets/huggingface_logo-noborder.svg",
        };
      }

      // First try to get the model directly
      try {
        const response = await axiosInstance.get(
          `https://huggingface.co/models-json?id=${modelId}`
        );
        const data = response.data.models[0];

        // Extract avatar URL from response
        let avatarUrl = null;

        // Check for author avatar
        if (data && data.authorData && data.authorData.avatarUrl) {
          avatarUrl = data.authorData.avatarUrl;
          if (avatarUrl.startsWith("/avatars/")) {
            avatarUrl = `https://huggingface.co${avatarUrl}`;
          }
          logger.info(`Found author avatar URL: ${avatarUrl}`);
        }

        return {
          ...data,
          avatarUrl,
        };
      } catch (error: any) {
        logger.warn(
          `Error fetching model data from ${modelId}: ${error.message}`
        );
      }
    } catch (error: any) {
      logger.error("Error in fetchModelData:", error);
      // Return default avatar if API call fails
      return {
        avatarUrl:
          "https://huggingface.co/front/assets/huggingface_logo-noborder.svg",
      };
    }
  }

  private async getHolderCount(tokenAddress: string): Promise<string> {
    try {
      const etherscanV2Url = "https://api.etherscan.io/v2/api";
      const apiKey = process.env.BASESCAN_API_KEY;

      if (!apiKey) {
        logger.warn(
          "BaseScan API key is missing, falling back to generated count"
        );
        return "0";
      }

      const response = await axiosInstance.get(etherscanV2Url, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "token",
          action: "tokenholdercount",
          contractaddress: tokenAddress,
          apikey: apiKey,
        },
      });

      let holderCount = "0";

      if (response.data?.status === "1") {
        holderCount = response.data.result;
      } else if (response.data?.status === "0") {
        logger.warn(
          `Unexpected response from Etherscan V2 API while fetching holder count for ${tokenAddress}: ${JSON.stringify(
            response.data.message
          )}`
        );
        return "0";
      }

      logger.info(`Fetched holder count for ${tokenAddress}: ${holderCount}`);
      return holderCount;
    } catch (error) {
      logger.error(`Error fetching holder count for ${tokenAddress}:`, error);
      return "0";
    }
  }

  // Retrieve the token graduation time in block number and  token price at a specific timestamp
  public async getTokenPrice(
    contractTokenInfo: ContractTokenInfo,
    timestamp: number
  ): Promise<[number, number]> {
    const graduationTime = contractTokenInfo.tradingOnUniswap
      ? await this.getGraduatedEventForToken(contractTokenInfo.token)
      : Number.MAX_SAFE_INTEGER;
    const toBlockNumber = await getBlockNumber(timestamp);

    const etherscanV2Url = "https://api.etherscan.io/v2/api";
    const apiKey = process.env.BASESCAN_API_KEY;

    if (!apiKey) {
      logger.warn(
        "BaseScan API key is missing, falling back to generated token price"
      );
      return [graduationTime, 0];
    }

    if (graduationTime >= toBlockNumber) {
      // Calculate Token Price from Pair Contract
      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          const topicForMintEvent = ethers.utils.id("Mint(uint256,uint256)");
          const topicForUpdatedReservesEvent = ethers.utils.id(
            "UpdatedReserves(uint256,uint256)"
          );

          // Retrieve the Mint Event Log
          const mintEventResponse = await axiosInstance.get(etherscanV2Url, {
            params: {
              chainid: 8453, // Base Mainnet
              module: "logs",
              action: "getLogs",
              address: contractTokenInfo.pair,
              topic0: topicForMintEvent,
              apikey: apiKey,
            },
          });

          const mintEvent = mintEventResponse.data?.result[0];
          if (!mintEvent) {
            return [graduationTime, 0];
          }

          const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
            ["uint256", "uint256"],
            mintEvent.data
          );
          let price = reserve1 / reserve0;

          const fromBlockNumber = parseInt(mintEvent.blockNumber);

          if (toBlockNumber <= fromBlockNumber) {
            return [graduationTime, price];
          }

          const updatedReservesEventResponse = await axiosInstance.get(
            etherscanV2Url,
            {
              params: {
                chainid: 8453, // Base Mainnet
                module: "logs",
                action: "getLogs",
                fromBlock: fromBlockNumber,
                toBlock: toBlockNumber,
                address: contractTokenInfo.pair,
                topic0: topicForUpdatedReservesEvent,
                apikey: apiKey,
              },
            }
          );

          const updatedReservesEvents =
            updatedReservesEventResponse.data?.result;

          if (!updatedReservesEvents) {
            return [graduationTime, price];
          }

          const closestEvent = updatedReservesEvents
            .reverse()
            .find((event: any) => parseInt(event.blockNumber) <= toBlockNumber);

          if (closestEvent) {
            const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
              ["uint256", "uint256"],
              closestEvent.data
            );
            price = reserve1 / reserve0;
          }

          return [graduationTime, price];
        } catch (error) {
          logger.error(
            `Attempt ${attempt} - Error fetching price for ${contractTokenInfo.token} at ${timestamp}:`,
            error
          );
          if (attempt === 5) return [graduationTime, 0];
        }
      }
    } else {
      // Calculate Token Price from UniswapV2 Pair Contract
      if (!process.env.UNISWAP_FACTORY_ADDRESS) {
        throw new Error(
          "UNISWAP_FACTORY_ADDRESS not set in environment variables"
        );
      }
      if (!process.env.PACA_CONTRACT_ADDRESS) {
        throw new Error(
          "PACA_CONTRACT_ADDRESS not set in environment variables"
        );
      }
      if (!this.provider) {
        throw new Error("Failed to initialize provider");
      }

      const uniswapFactoryContract = new ethers.Contract(
        process.env.UNISWAP_FACTORY_ADDRESS,
        uniswapFactory.abi,
        this.provider
      );
      const uniswapPairAddress = await uniswapFactoryContract.getPair(
        contractTokenInfo.agentToken,
        process.env.PACA_CONTRACT_ADDRESS
      );
      const uniswapPairContract = new ethers.Contract(
        uniswapPairAddress,
        uniswapPair.abi,
        this.provider
      );
      const token0 = await uniswapPairContract.token0();

      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          const topicForMintEvent = ethers.utils.id(
            "Mint(address,uint256,uint256)"
          );
          const topicForSyncEvent = ethers.utils.id("Sync(uint112,uint112)");

          // Retrieve the Mint Event Log
          const mintEventResponse = await axiosInstance.get(etherscanV2Url, {
            params: {
              chainid: 8453, // Base Mainnet
              module: "logs",
              action: "getLogs",
              address: uniswapPairAddress,
              topic0: topicForMintEvent,
              apikey: apiKey,
            },
          });

          const mintEvent = mintEventResponse.data?.result[0];
          if (!mintEvent) {
            return [graduationTime, 0];
          }

          const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
            ["uint256", "uint256"],
            mintEvent.data
          );
          let price =
            token0 == process.env.PACA_CONTRACT_ADDRESS
              ? reserve0 / reserve1
              : reserve1 / reserve0;

          const fromBlockNumber = parseInt(mintEvent.blockNumber);

          if (toBlockNumber <= fromBlockNumber) {
            return [graduationTime, price];
          }

          const syncEventResponse = await axiosInstance.get(etherscanV2Url, {
            params: {
              chainid: 8453, // Base Mainnet
              module: "logs",
              action: "getLogs",
              fromBlock: fromBlockNumber,
              toBlock: toBlockNumber,
              address: uniswapPairAddress,
              topic0: topicForSyncEvent,
              apikey: apiKey,
            },
          });

          const syncEvents = syncEventResponse.data?.result;

          if (!syncEvents) {
            return [graduationTime, price];
          }

          const closestEvent = syncEvents
            .reverse()
            .find((event: any) => parseInt(event.blockNumber) <= toBlockNumber);

          if (closestEvent) {
            const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
              ["uint112", "uint112"],
              closestEvent.data
            );
            token0 == process.env.PACA_CONTRACT_ADDRESS
              ? reserve0 / reserve1
              : reserve1 / reserve0;
          }

          return [graduationTime, price];
        } catch (error) {
          logger.error(
            `Attempt ${attempt} - Error fetching price for ${contractTokenInfo.agentToken} at ${timestamp}:`,
            error
          );
          if (attempt === 5) return [graduationTime, 0];
        }
      }
    }

    return [graduationTime, 0];
  }

  private async formatTokenInfo(
    contractTokenInfo: ContractTokenInfo,
    modelData: any,
    holderCount: string
  ): Promise<TokenInfo> {
    try {
      const pacaInUSD = 0.0011; // Assume 1 PACA equals to 0.0011 USD

      let currentPrice = 0;
      let reserve0 = 0;
      let reserve1 = 0;
      let totalSupply = 0;
      let circulatingSupply = 0;
      let tvl = 0;
      let volume24h: BigNumber = BigNumber.from(0);
      let volume24hDecimal = 0;

      if (contractTokenInfo.trading) {
        // Get reserves from the pair contract (match UDF logic) when tokens is trading on our platform
        const pairAddress = contractTokenInfo.pair;
        if (this.provider && pairAddress) {
          const pairContract = new ethers.Contract(
            pairAddress,
            FPAIR_ABI.abi,
            this.provider
          );
          const reserves = await pairContract.getReserves();
          reserve0 = parseFloat(ethers.utils.formatEther(reserves[0]));
          reserve1 = parseFloat(ethers.utils.formatEther(reserves[1]));
        }
        if (reserve0 > 0) {
          currentPrice = reserve1 / reserve0;
        }

        // Calculate Total Supply and Circulating Supply
        totalSupply = parseInt(
          ethers.utils.formatEther(contractTokenInfo.data.supply)
        );
        circulatingSupply = totalSupply;

        // Get the balance of the address to subtract
        const addressToSubtract = "0x7b19b8dbddddcdb5779350078cfe6704dcf524af";

        if (this.provider) {
          const tokenContract = new ethers.Contract(
            contractTokenInfo.token,
            FERC20_ABI.abi,
            this.provider
          );
          const balanceToSubtract = await tokenContract.balanceOf(
            addressToSubtract
          );
          const balanceInEther = parseFloat(
            ethers.utils.formatEther(balanceToSubtract)
          );
          circulatingSupply = totalSupply - balanceInEther;
        }

        // Calculate TVL
        tvl = pacaInUSD * reserve1;

        // Calculate Volume 24hr change
        volume24hDecimal =
          Date.now() / 1000 <
          contractTokenInfo.data.lastUpdated.toNumber() + 24 * 60 * 60
            ? parseFloat(
                ethers.utils.formatEther(contractTokenInfo.data.volume24H)
              ) * pacaInUSD
            : 0;
      } else {
        if (!process.env.UNISWAP_FACTORY_ADDRESS) {
          throw new Error(
            "UNISWAP_FACTORY_ADDRESS not set in environment variables"
          );
        }
        if (!process.env.PACA_CONTRACT_ADDRESS) {
          throw new Error(
            "PACA_CONTRACT_ADDRESS not set in environment variables"
          );
        }
        if (!this.provider) {
          throw new Error("Failed to initialize provider");
        }

        // Get reserves from the UniswapV2 pair contract when token is trading on Uniswap
        const uniswapFactoryContract = new ethers.Contract(
          process.env.UNISWAP_FACTORY_ADDRESS,
          uniswapFactory.abi,
          this.provider
        );
        const uniswapPairAddress = await uniswapFactoryContract.getPair(
          contractTokenInfo.agentToken,
          process.env.PACA_CONTRACT_ADDRESS
        );

        const uniswapPairContract = new ethers.Contract(
          uniswapPairAddress,
          uniswapPair.abi,
          this.provider
        );

        const reserves = await uniswapPairContract.getReserves();
        const token0 = await uniswapPairContract.token0();

        reserve0 = parseFloat(ethers.utils.formatEther(reserves[0]));
        reserve1 = parseFloat(ethers.utils.formatEther(reserves[1]));

        if (token0 == process.env.PACA_CONTRACT_ADDRESS) {
          currentPrice = reserve0 / reserve1;
          tvl = pacaInUSD * reserve0;
        } else {
          currentPrice = reserve1 / reserve0;
          tvl = pacaInUSD * reserve1;
        }

        // Get Total Supply
        const agentTokenContract = new ethers.Contract(
          contractTokenInfo.agentToken,
          FERC20_ABI.abi,
          this.provider
        );
        totalSupply = parseInt(
          ethers.utils.formatEther(await agentTokenContract.totalSupply())
        );
        circulatingSupply = totalSupply;

        // Calculate Volume 24hr change
        const etherscanV2Url = "https://api.etherscan.io/v2/api";
        const apiKey = process.env.BASESCAN_API_KEY;

        if (!apiKey) {
          logger.warn(
            "BaseScan API key is missing, falling back to generated token price"
          );
          throw new Error("Etherscan API Key is missing");
        }

        const fromBlockNumber = await getBlockNumber(
          Math.floor(Date.now() / 1000) - 24 * 60 * 60
        );
        const toBlockNumber = await this.provider.getBlockNumber();
        const topicForSwapEvent = ethers.utils.id(
          "Swap(address,uint256,uint256,uint256,uint256,address)"
        );
        // Retrieve the Swap Event Log
        const swapEventResponse = await axiosInstance.get(etherscanV2Url, {
          params: {
            chainid: 8453, // Base Mainnet
            module: "logs",
            action: "getLogs",
            fromBlock: fromBlockNumber,
            toBlock: toBlockNumber,
            address: uniswapPairAddress,
            topic0: topicForSwapEvent,
            apikey: apiKey,
          },
        });

        const swapEvents = swapEventResponse.data?.result;
        for (let i = 0; i < swapEvents.length; i++) {
          const [amount0In, amount1In, amount0Out, amount1Out] =
            ethers.utils.defaultAbiCoder.decode(
              ["uint256", "uint256", "uint256", "uint256"],
              swapEvents[i].data
            );

          if (token0 == process.env.PACA_CONTRACT_ADDRESS) {
            volume24h = volume24h.add(amount0In).add(amount0Out);
          } else {
            volume24h = volume24h.add(amount1In).add(amount1Out);
          }
        }
        volume24hDecimal =
          parseFloat(ethers.utils.formatEther(volume24h)) * pacaInUSD;
      }

      const [graduationTime, prevPrice] = await this.getTokenPrice(
        contractTokenInfo,
        Math.floor(Date.now() / 1000) - 24 * 60 * 60 // 24 hours ago in seconds
      );
      const priceChange = (currentPrice / prevPrice - 1) * 100;
      const priceInUSD = pacaInUSD * currentPrice;
      const marketCap = circulatingSupply * priceInUSD;

      const tokenInfo: TokenInfo = {
        Token: contractTokenInfo.data._name,
        AgentToken: contractTokenInfo.agentToken,
        MarketCap: this.formatCurrencyValue(marketCap.toString()),
        TotalSupply: this.formatNumberValue(totalSupply.toString()),
        CirculatingSupply: this.formatNumberValue(circulatingSupply.toString()),
        hrChg24: `${parseFloat(priceChange.toFixed(2))}%`,
        imgurl: modelData.avatarUrl || "",
        TVL: this.formatCurrencyValue(tvl.toString()),
        volume24h: this.formatCurrencyValue(volume24hDecimal.toString()),
        Holders: holderCount,
        contractAddress: contractTokenInfo.token,
        website: contractTokenInfo.website,
        isGraduated: contractTokenInfo.tradingOnUniswap,
        graduationTime: graduationTime,
        priceInPaca: currentPrice.toString(),
        priceInUSD: priceInUSD.toString(),
        verifiedAt: Date.now(),
        warningMessage: undefined,
      };

      return tokenInfo;
    } catch (error) {
      logger.error("Error formatting token info:", error);
      throw error;
    }
  }

  private formatCurrencyValue(value: string): string {
    try {
      const numValue = parseFloat(value);
      if (isNaN(numValue)) return "$0";

      // Format as currency with appropriate suffix (K, M, B)
      if (numValue >= 1e9) {
        return `$${(numValue / 1e9).toFixed(1)}B`;
      } else if (numValue >= 1e6) {
        return `$${(numValue / 1e6).toFixed(1)}M`;
      } else if (numValue >= 1e3) {
        return `$${(numValue / 1e3).toFixed(1)}K`;
      } else {
        return `$${numValue.toFixed(2)}`;
      }
    } catch (error) {
      return "$0";
    }
  }

  private formatNumberValue(value: string): string {
    try {
      const numValue = parseFloat(value);
      if (isNaN(numValue)) return "0";

      // Format with appropriate suffix (K, M, B)
      if (numValue >= 1e9) {
        return `${(numValue / 1e9).toFixed(1)}B`;
      } else if (numValue >= 1e6) {
        return `${(numValue / 1e6).toFixed(1)}M`;
      } else if (numValue >= 1e3) {
        return `${(numValue / 1e3).toFixed(1)}K`;
      } else {
        return numValue.toFixed(0);
      }
    } catch (error) {
      return "0";
    }
  }

  // Discover new tokens without fetching details
  private async discoverNewTokens(): Promise<string[]> {
    if (!this.contract) {
      logger.info("Contract not initialized, initializing now");
      await this.initializeContract();
    }

    if (!this.contract) {
      logger.error("Contract initialization failed during token discovery");
      return [];
    }

    const newTokenAddresses: string[] = [];
    let errorCount = 0;
    const MAX_ERRORS = 3;
    const BATCH_SIZE = 5; // Reduced batch size for better reliability
    const MAX_INDEX = 100; // Limit the maximum index to try

    try {
      // Start from the beginning if we haven't found any tokens
      let currentIndex =
        this.knownTokenAddresses.size === 0 ? 0 : this.lastProcessedIndex;
      let consecutiveEmptyResponses = 0;

      logger.info(`Starting token discovery from index ${currentIndex}`);

      while (
        consecutiveEmptyResponses < 3 &&
        errorCount < MAX_ERRORS &&
        currentIndex < MAX_INDEX
      ) {
        try {
          // Process tokens one by one instead of in batches for better reliability
          for (let i = 0; i < BATCH_SIZE; i++) {
            const index = currentIndex + i;
            logger.info(`Attempting to fetch token at index ${index}`);

            try {
              // Use a direct call with try/catch for each token
              const tokenAddress = await this.contract.tokenInfos(index);

              logger.info(
                `Got token address for index ${index}: ${tokenAddress}`
              );

              if (
                tokenAddress &&
                !this.knownTokenAddresses.has(tokenAddress) &&
                tokenAddress !== "0x0000000000000000000000000000000000000000"
              ) {
                this.knownTokenAddresses.add(tokenAddress);
                newTokenAddresses.push(tokenAddress);
                logger.info(
                  `Discovered new token at index ${index}: ${tokenAddress}`
                );
                consecutiveEmptyResponses = 0;
              } else {
                logger.info(
                  `Invalid or already known token at index ${index}: ${tokenAddress}`
                );
                consecutiveEmptyResponses++;
              }
            } catch (tokenError) {
              logger.error(
                `Error fetching token at index ${index}:`,
                tokenError
              );
              consecutiveEmptyResponses++;
            }
          }

          currentIndex += BATCH_SIZE;
        } catch (batchError) {
          logger.error(
            `Error during token discovery batch starting at index ${currentIndex}:`,
            batchError
          );
          errorCount++;
          currentIndex += BATCH_SIZE; // Still increment to try the next batch
        }
      }

      // Update the last processed index
      this.lastProcessedIndex = currentIndex;

      logger.info(
        `Token discovery completed. Found ${newTokenAddresses.length} new tokens. Total known tokens: ${this.knownTokenAddresses.size}`
      );
      return newTokenAddresses;
    } catch (error) {
      logger.error("Error in discoverNewTokens:", error);
      return [];
    }
  }

  // Fetch details for a specific token
  private async fetchTokenDetails(
    tokenAddress: string,
    retryCount = 0
  ): Promise<TokenInfo | null> {
    try {
      if (!this.provider) {
        this.initializeProvider();
      }

      if (!this.provider) {
        throw new Error("Failed to initialize provider");
      }

      // Validate token address
      if (
        !tokenAddress ||
        tokenAddress === "0x0000000000000000000000000000000000000000"
      ) {
        logger.error("Invalid token address");
        return null;
      }

      if (!this.contract) {
        throw new Error("Contract not initialized");
      }

      const tokenInfo: ContractTokenInfo = await Promise.race([
        this.contract.tokenInfo(tokenAddress),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Token info fetch timeout")), 15000)
        ),
      ]);

      // Fetch model data and holder count in parallel
      const [modelData, holderCount] = await Promise.all([
        this.fetchModelData(tokenInfo.website),
        this.getHolderCount(
          tokenInfo.tradingOnUniswap ? tokenInfo.agentToken : tokenAddress
        ),
      ]);

      // Format token info
      const formattedToken = await this.formatTokenInfo(
        tokenInfo,
        modelData,
        holderCount
      );

      // Mark the token as verified
      formattedToken.verifiedAt = Date.now();
      formattedToken.warningMessage = undefined;

      return formattedToken;
    } catch (error) {
      logger.error(`Error fetching details for token ${tokenAddress}:`, error);

      // Implement retry logic (max 2 retries)
      if (retryCount < 2) {
        logger.info(
          `Retrying fetch for token ${tokenAddress} (attempt ${
            retryCount + 1
          })...`
        );
        await new Promise((resolve) =>
          setTimeout(resolve, 2000 * Math.pow(2, retryCount))
        );
        return this.fetchTokenDetails(tokenAddress, retryCount + 1);
      }

      // If all retries fail, return a pending token
      return {
        Token: `PENDING: ${tokenAddress.substring(0, 8)}`,
        AgentToken: `PENDING: ${tokenAddress.substring(0, 8)}`,
        MarketCap: "PENDING",
        TotalSupply: "0",
        CirculatingSupply: "0",
        hrChg24: "PENDING",
        imgurl: "",
        TVL: "PENDING",
        volume24h: "PENDING",
        Holders: "PENDING",
        contractAddress: tokenAddress,
        website: "",
        isGraduated: false,
        graduationTime: 0,
        priceInPaca: "0",
        priceInUSD: "0",
        verifiedAt: Date.now(),
        warningMessage:
          "Financial data pending verification. Do not make investment decisions based on this information.",
      };
    }
  }

  // Method to get token holders
  async getTokenHolders(
    tokenAddress: string,
    page: number,
    offset: number
  ): Promise<{
    status: string;
    holders: Array<{
      TokenHolderAddress: string;
      TokenHolderQuantity: string;
    }>;
  }> {
    try {
      logger.info(`Getting holders for token ${tokenAddress}`);

      const etherscanV2Url = "https://api.etherscan.io/v2/api";
      const apiKey = process.env.BASESCAN_API_KEY;

      if (!apiKey) {
        logger.warn(
          "BaseScan API key is missing, falling back to generated count"
        );
        return {
          status: "0",
          holders: [],
        };
      }

      const response = await axiosInstance.get(etherscanV2Url, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "token",
          action: "tokenholderlist",
          contractaddress: tokenAddress,
          apikey: apiKey,
          page: page,
          offset: offset,
        },
      });

      const status = response.data.status;
      const holders = response.data.result;

      return {
        status: status,
        holders: holders,
      };
    } catch (error) {
      logger.error(`Error getting holders for token ${tokenAddress}:`, error);
      // Return empty holder list on error
      return {
        status: "0",
        holders: [],
      };
    }
  }

  // Method to get token graduation status
  async getTokenGraduationStatus(tokenAddress: string): Promise<{
    progress: number;
  }> {
    try {
      logger.info(`Getting Token Graduation Status for token ${tokenAddress}`);

      // Initialize provider/contract if needed
      if (!this.provider) {
        this.initializeProvider();
      }
      // Ensure provider is initialized
      if (!this.provider) {
        throw new Error("Failed to initialize provider");
      }

      if (!this.contract) {
        this.initializeContract();
      }
      if (!this.contract) {
        throw new Error("Failed to initialize contract");
      }

      if (!process.env.FFACTORY_CONTRACT_ADDRESS) {
        throw new Error(
          "FFACTORY_CONTRACT_ADDRESS not set in environment variables"
        );
      }
      if (!process.env.PACA_CONTRACT_ADDRESS) {
        throw new Error(
          "PACA_CONTRACT_ADDRESS not set in environment variables"
        );
      }

      const factoryContract = new ethers.Contract(
        process.env.FFACTORY_CONTRACT_ADDRESS,
        FFACTORY_ABI.abi,
        this.provider
      );

      const pairAddress = await factoryContract.getPair(
        tokenAddress,
        process.env.PACA_CONTRACT_ADDRESS
      );

      const pairContract = new ethers.Contract(
        pairAddress,
        FPAIR_ABI.abi,
        this.provider
      );

      const tokenContract = new ethers.Contract(
        tokenAddress,
        FERC20_ABI.abi,
        this.provider
      );

      // Get total supply
      const totalSupply = await tokenContract.totalSupply();
      logger.info(
        `Total supply for ${tokenAddress}: ${totalSupply.toString()}`
      );

      // Get Pair reserves
      const [reserveA, reserveB] = await pairContract.getReserves();

      const gradThreshold = await this.contract.gradThreshold();

      return {
        progress:
          ((totalSupply - reserveA) * 100) / (totalSupply - gradThreshold),
      };
    } catch (error) {
      logger.error(`Error getting holders for token ${tokenAddress}:`, error);
      // Return empty holder list on error
      return {
        progress: 0,
      };
    }
  }

  // Method to create a new token and save to database
  async createToken(tokenData: {
    modelName: string;
    ticker: string;
    huggingFaceLink: string;
    tokenAddress: string;
    transactionHash: string;
    creatorAddress: string;
  }): Promise<any> {
    try {
      logger.info(
        `Creating new token: ${tokenData.modelName} (${tokenData.ticker})`
      );

      // Check if token already exists
      const existingToken = await Token.findOne({
        tokenAddress: tokenData.tokenAddress,
      });

      if (existingToken) {
        logger.info(
          `Token ${tokenData.tokenAddress} already exists, updating...`
        );

        // Update existing token
        existingToken.updatedAt = new Date();
        // Recalculate tokenAge
        if (existingToken.createdAt) {
          const now = new Date();
          const diffTime = Math.abs(
            now.getTime() - existingToken.createdAt.getTime()
          );
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          existingToken.tokenAge = diffDays;
        }

        await existingToken.save();
        return existingToken;
      }

      // Fetch model data from Hugging Face
      const modelData = await this.fetchModelData(tokenData.huggingFaceLink);
      console.log("Model data:", modelData);
      // Create new token document
      const newToken = new Token({
        id: Date.now(), // Using timestamp as unique ID
        name: tokenData.modelName,
        status: "active",
        tokenAddress: tokenData.tokenAddress,
        description:
          modelData?.description || `AI Model Token for ${tokenData.modelName}`,
        lpAddress: "0x0000000000000000000000000000000000000000", // Default zero address
        symbol: tokenData.ticker,
        holderCount: 1, // Creator is the first holder
        mcapInVirtual: 0, // Initial market cap
        socials: {
          x: modelData?.twitter || "https://twitter.com", // Default value
          TWITTER: modelData?.twitter || "https://twitter.com", // Default value
          VERIFIED_LINKS: {
            TWITTER: modelData?.twitter || "https://twitter.com", // Default value
          },
        },
        image: {
          id: Date.now(),
          url: modelData?.avatarUrl || "https://example.com/default-avatar.png", // Default image URL
        },
        tokenAge: 0, // Will be calculated by pre-save middleware
      });

      // Save to database
      const savedToken = await newToken.save();

      logger.info(
        `Token ${tokenData.modelName} created successfully with ID: ${savedToken._id}`
      );

      return savedToken;
    } catch (error) {
      logger.error(`Error creating token ${tokenData.modelName}:`, error);
      throw error;
    }
  }

  // Method to update token age for all tokens
  async updateAllTokenAges(): Promise<void> {
    try {
      logger.info("Updating token ages for all tokens...");

      const tokens = await Token.find({});

      for (const token of tokens) {
        if (token.createdAt) {
          const now = new Date();
          const diffTime = Math.abs(now.getTime() - token.createdAt.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          token.tokenAge = diffDays;
          await token.save();
        }
      }

      logger.info(`Updated token ages for ${tokens.length} tokens`);
    } catch (error) {
      logger.error("Error updating token ages:", error);
      throw error;
    }
  }
}

// Create and export a singleton instance
const tokenService = new TokenService();
export default tokenService;
