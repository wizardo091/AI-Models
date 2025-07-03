import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { debounce } from "lodash";
import {
  Abi,
  type Address,
  formatEther,
  formatUnits,
  parseEther,
  zeroAddress,
} from "viem";
import { toBigInt } from "ethers";
import { readContract, writeContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import FRouter from "@/abi/FRouter.json";
import Bonding from "@/abi/Bonding.json";
import PacaAI from "@/abi/PacaAI.json";
import uniswapRouter from "@uniswap/v2-periphery/build/IUniswapV2Router02.json";
import { ENVS } from "@/configuration";
import { TokenInput } from "@/components/swap/TokenInput";
import { GradientButton } from "@/components/ui/button";
import toast from "react-hot-toast";
import { IModel } from "@/lib/interface";
import { usePriceHistoryUpdate } from "@/hooks/usePriceHistoryUpdate";

type Token = "PACA" | "USDC" | "WETH";

type TokenInfo = {
  icon: string;
  price: number;
  decimals: number;
  address: Address;
  balance: string;
};

type TokenDetails = Record<Token, TokenInfo>;

type TokenDetail = {
  Price: number;
  priceInPaca: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
  Holders: number;
  TotalSupply?: string;
  CirculatingSupply?: string;
};

interface SwapInterfaceProps {
  modelData: IModel;
  tokenAddress: string | null;
  agentTokenAddress: string | null;
  isGraduated: boolean;
  tokenDetail: TokenDetail | undefined;
  ticker: string | null;
}

const SwapInterface: React.FC<SwapInterfaceProps> = ({
  modelData,
  tokenAddress,
  agentTokenAddress,
  isGraduated,
  tokenDetail,
  ticker,
}) => {
  const { address: userAddress, isConnected } = useAccount();
  const [selectedToken, setSelectedToken] = useState<Token>("PACA");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [tokenBalances, setTokenBalances] = useState<Record<string, string>>({
    PACA: "0",
    USDC: "0",
    WETH: "0",
    model: "0",
  });
  const [usdEquivalent, setUsdEquivalent] = useState("0.00");
  const [outputUsdEquivalent, setOutputUsdEquivalent] = useState("0.00");

  const tokens: TokenDetails = {
    PACA: {
      icon: "/alpaca.png",
      price: 0.0011, // Fixed PACA price
      decimals: 18,
      address: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.PACA,
    },
    USDC: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      price: 1, // USDC is always 1:1
      decimals: 6,
      address: ENVS.USDC_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.USDC,
    },
    WETH: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
      price: 0, // Will be fetched from CoinGecko
      decimals: 18,
      address: ENVS.WETH_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.WETH,
    },
  };

  // Fetch ETH price from CoinGecko
  useEffect(() => {
    const fetchEthPrice = async () => {
      try {
        const response = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
        );
        if (response.ok) {
          const data = await response.json();
          const ethPrice = data.ethereum.usd;
          tokens.WETH.price = ethPrice;
        }
      } catch (error) {
        console.error("Error fetching ETH price:", error);
      }
    };
    fetchEthPrice();
  }, []);

  // Calculate output amount based on known prices
  const calculateOutputAmount = useCallback(
    async (inputAmount: string) => {
      if (!inputAmount || isNaN(Number(inputAmount)) || !tokenAddress) {
        setToAmount("0");
        return;
      }
      try {
        if (!isGraduated) {
          // Calculate Swap fee for buy method
          const fee = (await readContract(config, {
            address: ENVS.FACTORY_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "buyTax",
          })) as bigint;

          const txFee = (fee * parseEther(inputAmount)) / toBigInt(100);

          // Fetch the output amount from FRouter contract
          const args = isBuyMode
            ? [
                tokenAddress,
                ENVS.PACAAI_CONTRACT_ADDRESS,
                parseEther(inputAmount) - txFee,
              ]
            : [tokenAddress, zeroAddress, parseEther(inputAmount)];
          const outputAmount = (await readContract(config, {
            address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: args,
          })) as bigint;

          setToAmount(formatEther(outputAmount) || "0");
        } else {
          const path = isBuyMode
            ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
            : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];

          // Fetch the estimated output amount from UniswapV2 Router Contract
          const outputAmount = (await readContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: [parseEther(inputAmount), path],
          })) as bigint[];

          setToAmount(formatEther(outputAmount[1]) || "0");
        }
      } catch (error) {
        console.error("Error calculating output amount:", error);
        setToAmount("0");
      }
    },
    [tokenAddress, isBuyMode, setToAmount, isGraduated, agentTokenAddress]
  );

  const debouncedCalculate = useMemo(
    () => debounce(calculateOutputAmount, 500),
    [calculateOutputAmount]
  );

  useEffect(() => {
    return () => {
      debouncedCalculate.cancel();
    };
  }, [debouncedCalculate]);

  // Calculate USD values
  const calculateUsdValue = useCallback(
    (amount: string, tokenType: Token | "MODEL") => {
      if (!amount || isNaN(Number(amount))) {
        return "0.00";
      }

      const amountNum = Number(amount);
      const price =
        tokenType === "MODEL"
          ? tokenDetail?.Price || 0
          : tokens[tokenType].price;

      return (amountNum * price).toFixed(4);
    },
    [tokenDetail, tokens]
  );

  // Update USD values when amounts change
  useEffect(() => {
    if (fromAmount) {
      const usdValue = calculateUsdValue(fromAmount, selectedToken);
      setUsdEquivalent(usdValue);
    } else {
      setUsdEquivalent("0.00");
    }
  }, [fromAmount, selectedToken, calculateUsdValue, setUsdEquivalent]);

  useEffect(() => {
    if (toAmount) {
      const targetToken = isBuyMode ? "MODEL" : selectedToken;
      const usdValue = calculateUsdValue(toAmount, targetToken);
      setOutputUsdEquivalent(usdValue);
    } else {
      setOutputUsdEquivalent("0.00");
    }
  }, [
    toAmount,
    isBuyMode,
    selectedToken,
    calculateUsdValue,
    setOutputUsdEquivalent,
  ]);

  // Handle max button click
  const handleMaxClick = useCallback(() => {
    const maxAmount = isBuyMode
      ? tokens[selectedToken].balance
      : tokenBalances.model;
    setFromAmount(maxAmount);
    calculateOutputAmount(maxAmount);
  }, [isBuyMode, selectedToken, tokenBalances, calculateOutputAmount]);

  // Validate amount
  const validateAmount = useCallback(
    (value: string) => {
      // Allow empty string or "0"
      if (!value || value === "0") return true;

      const numValue = Number(value);
      const maxBalance = isBuyMode
        ? Number(tokens[selectedToken].balance)
        : Number(tokenBalances.model);
      return !isNaN(numValue) && numValue <= maxBalance && numValue > 0;
    },
    [tokens, selectedToken, isBuyMode, tokenBalances]
  );

  // Function to update token balances
  const updateTokenBalances = useCallback(async () => {
    if (!isConnected || !userAddress) return;

    try {
      // Get balances for all tokens through API
      const fetchBalance = async (tokenAddr: string) => {
        const response = await fetch(
          `/api/token-balance?tokenAddress=${tokenAddr}&userAddress=${userAddress}`
        );
        if (!response.ok) {
          console.error(
            `Error fetching balance for ${tokenAddr}:`,
            await response.text()
          );
          return "0";
        }
        const data = await response.json();
        return formatUnits(data.value, data.decimals);
      };

      // Fetch all balances in parallel
      const [pacaBalance, usdcBalance, wethBalance, modelBalance] =
        await Promise.all([
          fetchBalance(ENVS.PACAAI_CONTRACT_ADDRESS),
          fetchBalance(ENVS.USDC_CONTRACT_ADDRESS),
          fetchBalance(ENVS.WETH_CONTRACT_ADDRESS),
          tokenAddress && tokenAddress !== zeroAddress
            ? fetchBalance(tokenAddress)
            : "0",
        ]);

      // Update balances
      setTokenBalances({
        PACA: pacaBalance,
        USDC: usdcBalance,
        WETH: wethBalance,
        model: modelBalance,
      });
    } catch (error) {
      console.error("Error updating token balances:", error);
    }
  }, [isConnected, userAddress, tokenAddress, setTokenBalances]);

  // Get the updatePriceHistory function from the hook
  const { updatePriceHistory } = usePriceHistoryUpdate(tokenAddress);

  // Handle swap execution
  const handleSwap = useCallback(async () => {
    if (!isConnected || !fromAmount || !tokenAddress) return;

    try {
      const amountInBigInt = parseEther(fromAmount);

      if (!isGraduated) {
        // Check current PacaAI allowance first
        try {
          const currentAllowance = (await readContract(config, {
            address: (isBuyMode
              ? ENVS.PACAAI_CONTRACT_ADDRESS
              : tokenAddress) as Address,
            abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
            functionName: "allowance",
            args: [
              userAddress as Address,
              ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            ],
          })) as bigint;

          // Only request approval if needed
          if (currentAllowance < amountInBigInt) {
            setIsApproving(true);
            toast.loading("Approving tokens...", { id: "approve" });
            try {
              const approveTx = await writeContract(config, {
                address: (isBuyMode
                  ? ENVS.PACAAI_CONTRACT_ADDRESS
                  : tokenAddress) as Address,
                abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
                functionName: "approve",
                args: [ENVS.ROUTER_CONTRACT_ADDRESS as Address, amountInBigInt],
              });

              // Log the approval transaction hash
              console.log("Approval transaction sent:", approveTx);

              try {
                // Wait for the approval transaction with timeout
                console.log("Waiting for approval confirmation...");
                const receipt = await publicClient.waitForTransactionReceipt({
                  hash: approveTx,
                  timeout: 60_000, // 60 seconds timeout
                });
                console.log("Approval confirmed:", receipt);
                setIsApproving(false);
                toast.success("Tokens approved successfully!", {
                  id: "approve",
                });
              } catch (error) {
                console.error(
                  "Error waiting for approval confirmation:",
                  error
                );
                setIsApproving(false);
                toast.error("Token approval failed", { id: "approve" });
                throw error;
              }
            } catch (error) {
              console.error("Error in approval transaction:", error);
              setIsApproving(false);
              toast.error("Token approval failed", { id: "approve" });
              throw error;
            }
          }

          // Now proceed with the swap
          toast.loading(
            `Swapping ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}...`,
            { id: "swap" }
          );
          const swapTx = await writeContract(config, {
            address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
            abi: Bonding.abi as Abi,
            functionName: isBuyMode ? "buy" : "sell",
            args: [amountInBigInt, tokenAddress as Address],
          });

          console.log("Swap transaction sent:", swapTx);
          setIsSwapping(true);

          try {
            const receipt = await publicClient.waitForTransactionReceipt({
              hash: swapTx,
              timeout: 60_000,
            });
            console.log("Swap confirmed:", receipt);
            setIsSwapping(false);
            // Clear inputs after successful swap
            setFromAmount("");
            setToAmount("");
            setUsdEquivalent("0.00");
            setOutputUsdEquivalent("0.00");
            toast.success(
              `Successfully swapped ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}!`,
              { id: "swap" }
            );
            // Refresh balances after successful swap
            await updateTokenBalances();
            // Update price history after successful swap
            await updatePriceHistory();
          } catch (error) {
            console.error("Error waiting for swap confirmation:", error);
            setIsSwapping(false);
            toast.error("Swap transaction failed", { id: "swap" });
            throw error;
          }
        } catch (error) {
          console.error("Error in buy process:", error);
          setIsApproving(false);
          setIsSwapping(false);
          toast.error("Transaction failed", { id: "swap" });
          throw error;
        }
      } else {
        // Check current PacaAI allowance first
        try {
          const currentAllowance = (await readContract(config, {
            address: (isBuyMode
              ? ENVS.PACAAI_CONTRACT_ADDRESS
              : agentTokenAddress) as Address,
            abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
            functionName: "allowance",
            args: [
              userAddress as Address,
              ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            ],
          })) as bigint;

          // Only request approval if needed
          if (currentAllowance < amountInBigInt) {
            setIsApproving(true);
            toast.loading("Approving tokens...", { id: "approve" });
            try {
              const approveTx = await writeContract(config, {
                address: (isBuyMode
                  ? ENVS.PACAAI_CONTRACT_ADDRESS
                  : agentTokenAddress) as Address,
                abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
                functionName: "approve",
                args: [ENVS.UNISWAP_ROUTER_ADDRESS as Address, amountInBigInt],
              });

              // Log the approval transaction hash
              console.log("Approval transaction sent:", approveTx);

              try {
                // Wait for the approval transaction with timeout
                console.log("Waiting for approval confirmation...");
                const receipt = await publicClient.waitForTransactionReceipt({
                  hash: approveTx,
                  timeout: 60_000, // 60 seconds timeout
                });
                console.log("Approval confirmed:", receipt);
                setIsApproving(false);
                toast.success("Tokens approved successfully!", {
                  id: "approve",
                });
              } catch (error) {
                console.error(
                  "Error waiting for approval confirmation:",
                  error
                );
                setIsApproving(false);
                toast.error("Token approval failed", { id: "approve" });
                throw error;
              }
            } catch (error) {
              console.error("Error in approval transaction:", error);
              setIsApproving(false);
              toast.error("Token approval failed", { id: "approve" });
              throw error;
            }
          }

          // Now proceed with the swap
          toast.loading(
            `Swapping ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}...`,
            { id: "swap" }
          );
          const path = isBuyMode
            ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
            : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];

          const amountOutMin =
            (parseEther(toAmount) * toBigInt(95)) / toBigInt(100); // 5% slippage
          const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

          const swapTx = await writeContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName: "swapExactTokensForTokens",
            args: [amountInBigInt, amountOutMin, path, userAddress, deadline],
          });

          console.log("Swap transaction sent:", swapTx);
          setIsSwapping(true);

          try {
            const receipt = await publicClient.waitForTransactionReceipt({
              hash: swapTx,
              timeout: 60_000,
            });
            console.log("Swap confirmed:", receipt);
            setIsSwapping(false);
            // Clear inputs after successful swap
            setFromAmount("");
            setToAmount("");
            setUsdEquivalent("0.00");
            setOutputUsdEquivalent("0.00");
            toast.success(
              `Successfully swapped ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}!`,
              { id: "swap" }
            );
            // Refresh balances after successful swap
            await updateTokenBalances();
            // Update price history after successful swap
            await updatePriceHistory();
          } catch (error) {
            console.error("Error waiting for swap confirmation:", error);
            setIsSwapping(false);
            toast.error("Swap transaction failed", { id: "swap" });
            throw error;
          }
        } catch (error) {
          console.error("Error in buy process:", error);
          setIsApproving(false);
          setIsSwapping(false);
          toast.error("Transaction failed", { id: "swap" });
          throw error;
        }
      }
    } catch (error) {
      console.error("Error in swap process:", error);
      setIsApproving(false);
      setIsSwapping(false);
      toast.error("Transaction failed", { id: "swap" });
      throw error;
    }
  }, [
    isConnected,
    fromAmount,
    tokenAddress,
    isBuyMode,
    tokens,
    selectedToken,
    userAddress,
    updateTokenBalances,
    setUsdEquivalent,
    setOutputUsdEquivalent,
    modelData,
    toAmount,
    updatePriceHistory,
    isGraduated,
    agentTokenAddress,
  ]);

  return (
    <div
      className={`flex flex-col w-full bg-white/5 border-2 border-[#484848] rounded-lg p-5 lg:p-8 gap-5 backdrop-blur-xl`}
    >
      <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl text-center w-full block">
        Swap
      </span>
      <div className="flex flex-col w-full items-center border-t-[1px] border-white border-opacity-20 gap-4 pt-4">
        <div className="flex flex-col w-full gap-4">
          {/* From Token */}
          <TokenInput
            isBuyMode={isBuyMode}
            isFromToken={true}
            selectedToken={selectedToken}
            tokens={tokens}
            modelData={modelData}
            ticker={ticker}
            tokenBalances={tokenBalances}
            inputValue={fromAmount}
            onInputChange={setFromAmount}
            inputDisabled={isApproving || isSwapping}
            usdEquivalent={usdEquivalent}
            onMaxClick={handleMaxClick}
            onTokenSelect={setSelectedToken}
          />

          {/* Swap Icon */}
          <div
            className="relative h-8 md:h-10 w-full flex items-center justify-center cursor-pointer"
            onClick={() => {
              setIsBuyMode(!isBuyMode);
              setFromAmount("");
              setToAmount("");
              setUsdEquivalent("0.00");
              setOutputUsdEquivalent("0.00");
            }}
          >
            <div className="absolute bg-[#0D0D0D] p-1 md:p-2 rounded-full">
              <div className="bg-[#151515] p-1 md:p-2 rounded-full border border-[#333333] hover:bg-[#252525]">
                <img
                  src="/swap.svg"
                  alt="Swap"
                  className="w-4 h-4 md:w-5 md:h-5"
                />
              </div>
            </div>
          </div>

          {/* To Token */}
          <TokenInput
            isBuyMode={isBuyMode}
            isFromToken={false}
            selectedToken={selectedToken}
            tokens={tokens}
            modelData={modelData}
            ticker={ticker}
            tokenBalances={tokenBalances}
            inputValue={toAmount}
            inputDisabled={true}
            usdEquivalent={outputUsdEquivalent}
            onTokenSelect={setSelectedToken}
          />

          {/* Swap Button */}
          {isConnected ? (
            <GradientButton
              name={
                isApproving
                  ? "Approving..."
                  : isSwapping
                    ? "Swapping..."
                    : isBuyMode
                      ? "Buy"
                      : "Sell"
              }
              isActive={true}
              onClick={handleSwap}
              disabled={isApproving || isSwapping}
            />
          ) : (
            <div
              className="w-full bg-gradient-to-r from-[#FF6B6B] to-[#6FCFB2] p-[1px] rounded-xl"
              style={{
                backgroundImage:
                  "linear-gradient(93.06deg, rgb(255, 107, 107) 2.66%, rgb(111, 207, 178) 98.99%)",
              }}
            >
              <button className="w-full h-12 md:h-14 rounded-xl font-medium text-base md:text-lg bg-[#151515] text-white hover:bg-opacity-90 transition-all">
                Connect Wallet
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SwapInterface;
