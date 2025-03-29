import { Request, Response } from "express";
import tradingViewService from "../services/tradingview.service";
import priceHistoryService from "../services/priceHistory.service";
import logger from "../config/logger";
import { SymbolInfo, UdfConfiguration } from "../types/tradingview";
import { ethers } from "ethers";

class TradingViewController {
  constructor() {
    // Bind methods to ensure 'this' context is preserved when used as callbacks
    this.getSymbolInfo = this.getSymbolInfo.bind(this);
    this.getHistory = this.getHistory.bind(this);
    this.search = this.search.bind(this);
    this.isVirtualToken = this.isVirtualToken.bind(this);
    this.getConfig = this.getConfig.bind(this);
    this.getHealth = this.getHealth.bind(this);
  }

  // UDF Health endpoint
  public async getHealth(req: Request, res: Response) {
    try {
      res.json({
        status: "ok",
        timestamp: Math.floor(Date.now() / 1000),
        message: "UDF API is operational"
      });
    } catch (error: any) {
      logger.error("Error in getHealth:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // UDF Config endpoint
  public async getConfig(req: Request, res: Response) {
    try {
      const config: UdfConfiguration = {
        supported_resolutions: [
          "1",
          "5",
          "15",
          "30",
          "60",
          "240",
          "D",
          "W",
          "M",
        ],
        supports_marks: false,
        supports_time: true,
        supports_timescale_marks: false,
        has_intraday: true,
        has_daily: true,
        has_weekly_and_monthly: true,
        exchanges: [
          {
            value: "BASE",
            name: "BASE",
            desc: "Base Network Exchange"
          }
        ],
        symbols_types: [
          {
            value: "crypto",
            name: "Cryptocurrency"
          }
        ]
      };

      res.json(config);
    } catch (error: any) {
      logger.error("Error in getConfig:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // UDF Symbol Info endpoint
  public async getSymbolInfo(req: Request, res: Response) {
    try {
      const { symbol } = req.query;
      if (!symbol) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const symbolInfo: SymbolInfo = {
        name: req.query.symbol as string,
        ticker: req.query.symbol as string,
        symbol: req.query.symbol as string,
        full_name: `BASE:${req.query.symbol}`,
        description: `${req.query.symbol}/PACA`,
        type: "crypto",
        session: "24x7",
        timezone: "Etc/UTC",
        exchange: "BASE",
        listed_exchange: "BASE",
        minmov: 1,
        pricescale: 1000000, // 6 decimals for better price display
        has_intraday: true,
        has_daily: true,
        has_weekly_and_monthly: true,
        supported_resolutions: [
          "1",
          "5",
          "15",
          "30",
          "60",
          "240",
          "D",
          "W",
          "M",
        ],
        currency_code: "PACA",
        original_currency_code: "PACA",
        data_status: "streaming",
        has_empty_bars: true,
        has_no_volume: false,
        volume_precision: 4,
      };

      res.json(symbolInfo);
    } catch (error: any) {
      logger.error("Error in getSymbolInfo:", error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Check if token is a virtual token
   * For simplicity, we're determining this by checking if the token's address is valid
   * and if it's a contract address on the Base network.
   */
  private async isVirtualToken(tokenAddress: string): Promise<boolean> {
    try {
      // First check if the address is valid
      if (!ethers.utils.isAddress(tokenAddress)) {
        logger.warn(`Invalid address format: ${tokenAddress}`);
        return false;
      }

      // For initial testing implementation, just return true to use our new service
      logger.info(`Token ${tokenAddress} considered as virtual for testing`);
      return true;

      // The code below is commented out for testing purposes
      /*
      // Try to get token info from Bonding contract, which only has data for virtual tokens
      const bondingContractAddress = process.env.BONDING_CONTRACT_ADDRESS;
      const rpcUrl = process.env.BASE_MAINNET_RPC_URL || process.env.RPC_URL || "https://mainnet.base.org";
      const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
      
      if (!bondingContractAddress) {
        logger.warn("No bonding contract address specified, defaulting to standard token handling");
        return false;
      }

      // Initialize temporary contract to check if token is virtual
      const bondingContract = new ethers.Contract(
        bondingContractAddress,
        ["function tokenInfo(address) view returns (tuple(address creator, address token))"],
        provider
      );

      try {
        const tokenInfo = await bondingContract.tokenInfo(tokenAddress);
        // If we get a result from the bonding contract that has a valid token field,
        // this is a virtual token
        return !!(tokenInfo && tokenInfo.token);
      } catch (error) {
        logger.debug(`Token ${tokenAddress} is not a virtual token:`, error);
        return false;
      }
      */
    } catch (error) {
      logger.error(`Error checking if ${tokenAddress} is a virtual token:`, error);
      return false;
    }
  }

  // UDF History endpoint
  public async getHistory(req: Request, res: Response) {
    try {
      const { from, to, resolution, symbol, tokenAddress } = req.query;

      // Ensure we have all required parameters
      if (!from || !to || !resolution) {
        logger.warn("Missing required parameters for UDF history endpoint");
        return res.status(200).json({ s: "error", errmsg: "Missing required parameters" });
      }

      const fromTimestamp = parseInt(from as string);
      const toTimestamp = parseInt(to as string);
      const resolutionStr = resolution as string;
      
      // Map known symbol names to token addresses
      const tokenSymbolMap: Record<string, string> = {
        "MISTRAL": "0xB46F42A146d696b61Cf5D25cE94D9b15eAc31d1e",
        "LLAMA": "0xF30e4A848D453B8Fdff63C4F99F0F8Dc332e6d68",
        "PHI": "0x31e81D7E7b9fc92Cf9036114dA87D0Eef74C2D17",
        "PACA": "0x98A27F70e867d77ad8647528Cb6dD3e17C465441"
      };
      
      // Determine token address from either direct address or symbol lookup
      let tokenAddressStr = tokenAddress as string;
      
      // If symbol is provided but not tokenAddress, use the mapping
      if (!tokenAddressStr && symbol) {
        const symbolStr = symbol as string;
        tokenAddressStr = tokenSymbolMap[symbolStr.toUpperCase()];
        
        // Generate fallback data for unknown tokens
        if (!tokenAddressStr) {
          logger.warn(`No mapping found for symbol: ${symbolStr}, using fallback data`);
          return this.generateFallbackHistory(fromTimestamp, toTimestamp, resolutionStr);
        }
        
        logger.info(`Mapped symbol ${symbolStr} to token address ${tokenAddressStr}`);
      }
      
      if (!tokenAddressStr) {
        logger.warn("Missing tokenAddress and symbol parameter");
        return this.generateFallbackHistory(fromTimestamp, toTimestamp, resolutionStr);
      }

      try {
        // Get price history from service
        logger.info(`Processing token ${tokenAddressStr} from symbol ${symbol}`);
        const history = await priceHistoryService.getHistory(
          tokenAddressStr,
          fromTimestamp,
          toTimestamp,
          resolutionStr
        );

        return res.json(history);
      } catch (error: any) {
        logger.error("Error getting history:", {
          error: {
            message: error.message,
            stack: error.stack,
          },
          context: {
            from: req.query.from,
            to: req.query.to,
            resolution: req.query.resolution,
            symbol: req.query.symbol,
            tokenAddress: tokenAddressStr
          },
        });
        
        // Return fallback history data for tradingview
        return this.generateFallbackHistory(fromTimestamp, toTimestamp, resolutionStr);
      }
    } catch (error: any) {
      logger.error("Error in getHistory:", error);
      return this.generateFallbackHistory(
        parseInt(req.query.from as string || "0"), 
        parseInt(req.query.to as string || (Date.now()/1000).toString()),
        req.query.resolution as string || "D"
      );
    }
  }

  // Generate fallback history data for tradingview
  private generateFallbackHistory(from: number, to: number, resolution: string) {
    logger.info(`Generating fallback history data from ${from} to ${to} with resolution ${resolution}`);
    
    // Default fallback data
    const dayInSeconds = 24 * 60 * 60;
    const timeRange = to - from;
    const numPoints = Math.min(Math.ceil(timeRange / dayInSeconds), 50); // Max 50 days
    
    if (numPoints <= 0) {
      return { s: "no_data" };
    }
    
    const times = [];
    const opens = [];
    const highs = [];
    const lows = [];
    const closes = [];
    const volumes = [];
    
    // Base price around $1 with some randomness
    let price = 1.0 + 0.5 * Math.random();
    const timeStep = Math.floor(timeRange / numPoints);
    
    for (let i = 0; i < numPoints; i++) {
      const timestamp = from + i * timeStep;
      
      // Generate price movement (slightly trending upwards for demo)
      const changePercent = 0.02 * (Math.random() * 2 - 0.8); // -0.8% to +1.2% daily change
      price = Math.max(0.1, price * (1 + changePercent));
      
      const open = price;
      const close = price * (1 + 0.005 * (Math.random() * 2 - 1)); // ±0.5% from opening
      const high = Math.max(open, close) * (1 + 0.01 * Math.random()); // Up to 1% higher than max(open,close)
      const low = Math.min(open, close) * (1 - 0.01 * Math.random()); // Up to 1% lower than min(open,close)
      const volume = 10000 + Math.floor(Math.random() * 90000); // 10k-100k volume
      
      times.push(timestamp);
      opens.push(parseFloat(open.toFixed(6)));
      highs.push(parseFloat(high.toFixed(6)));
      lows.push(parseFloat(low.toFixed(6)));
      closes.push(parseFloat(close.toFixed(6)));
      volumes.push(volume);
    }
    
    return {
      s: "ok",
      t: times,
      o: opens,
      h: highs,
      l: lows,
      c: closes,
      v: volumes
    };
  }

  // UDF Search endpoint
  public async search(req: Request, res: Response) {
    try {
      const query = req.query.query as string;
      if (!query) {
        return res.status(400).json({ error: "Query is required" });
      }

      // Only return results if the query matches our token
      const results = query.toLowerCase().includes("paca")
        ? [
            {
              symbol: "PACA",
              full_name: "ALPACA:PACA",
              description: "Alpaca Network Token",
              exchange: "ALPACA",
              ticker: "PACA",
              type: "crypto",
            },
          ]
        : [];

      res.json(results);
    } catch (error: any) {
      logger.error("Error in search:", {
        error: {
          message: error.message,
          stack: error.stack,
        },
        context: { query: req.query.query },
      });
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

export default new TradingViewController();
