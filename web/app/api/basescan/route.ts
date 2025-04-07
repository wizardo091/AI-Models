import { NextResponse } from "next/server";
import { formatEther } from "viem";
import { createPublicClient, http } from "viem";
import { base } from "viem/chains";
import Bonding from "@/abi/Bonding.json";

// Direct access to environment variables instead of importing ENVS
const BASESCAN_API_KEY = process.env.NEXT_PUBLIC_BASESCAN_API_KEY;
const BASE_RPC_URL =
  process.env.NEXT_PUBLIC_BASE_RPC_URL || "https://mainnet.base.org";
const BONDING_CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS;
console.log(BONDING_CONTRACT_ADDRESS);
// Helper function to safely convert BigInt to string
const safeBigIntToString = (value: any) => {
  if (typeof value === "bigint") {
    return value.toString();
  }
  return value;
};

// Helper function to make objects with BigInt serializable
const makeSerializable = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (typeof obj === "bigint") {
    return obj.toString();
  }
  if (Array.isArray(obj)) {
    return obj.map(makeSerializable);
  }
  if (typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [key, makeSerializable(value)])
    );
  }
  return obj;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get("tokenAddress");

  console.log("BaseScan API called with token address:", tokenAddress);

  if (!tokenAddress) {
    return NextResponse.json(
      { error: "Token address is required" },
      { status: 400 }
    );
  }

  if (!BONDING_CONTRACT_ADDRESS) {
    return NextResponse.json(
      {
        error: "Bonding contract address is not configured",
      },
      { status: 500 }
    );
  }

  try {
    // Initialize Viem client within the request handler to avoid initialization errors
    const client = createPublicClient({
      chain: base,
      transport: http(BASE_RPC_URL),
    });

    // Verify we have the ABI
    if (!Bonding.abi) {
      throw new Error("Bonding ABI is not defined");
    }

    console.log("Fetching token data from Bonding contract...");
    let tokenInfo;
    try {
      tokenInfo = await client.readContract({
        address: BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: "tokenInfo",
        args: [tokenAddress as `0x${string}`],
      });
    } catch (contractError) {
      console.error("Contract call error:", contractError);
      return NextResponse.json(
        {
          error: "Contract call failed",
          details:
            contractError instanceof Error
              ? contractError.message
              : "Unknown contract error",
        },
        { status: 500 }
      );
    }

    if (!tokenInfo || !Array.isArray(tokenInfo)) {
      return NextResponse.json(
        {
          error: "Invalid token info response",
          details: JSON.stringify(makeSerializable(tokenInfo)),
        },
        { status: 500 }
      );
    }

    // Extract the data we need from the array
    try {
      const [
        creator,
        token,
        pair,
        agentToken,
        data,
        description,
        cores,
        image,
        twitter,
        telegram,
        youtube,
        website,
        trading,
        tradingOnUniswap,
      ] = tokenInfo;

      if (!data || typeof data !== "object") {
        return NextResponse.json(
          {
            error: "Invalid data structure in token info",
            details: JSON.stringify(makeSerializable(data)),
          },
          { status: 500 }
        );
      }

      // Extract token data from the nested array
      const tokenData = data as any;
      const name = tokenData.name || "";
      const ticker = tokenData.ticker || "";
      const supply = tokenData.supply || BigInt(0);
      const price = tokenData.price || BigInt(0);
      const marketCap = tokenData.marketCap || BigInt(0);
      const liquidity = tokenData.liquidity || BigInt(0);
      const volume24H = tokenData.volume24H || BigInt(0);
      const prevPrice = tokenData.prevPrice || BigInt(0);

      // Get holder count from Etherscan V2 API
      console.log("Fetching holder count from Etherscan V2 API...");
      let holderCount = 0;

      if (BASESCAN_API_KEY) {
        try {
          const etherscanV2Url = "https://api.etherscan.io/v2/api";
          const url = new URL(etherscanV2Url);
          url.searchParams.set("chainid", "8453"); // Base Mainnet
          url.searchParams.set("module", "token");
          url.searchParams.set("action", "tokenholderlist");
          url.searchParams.set("contractaddress", tokenAddress);
          url.searchParams.set("apikey", BASESCAN_API_KEY);
          url.searchParams.set("page", "1");
          url.searchParams.set("offset", "100"); // Fetch up to 100 holders

          const holderCountResponse = await fetch(url.toString());

          if (holderCountResponse.ok) {
            const holderCountData = await holderCountResponse.json();
            if (holderCountData.status === "1" && holderCountData.result) {
              holderCount = holderCountData.result.length;
            }
          }
        } catch (holderError) {
          console.warn("Error fetching holder count:", holderError);
          // Continue without holder count
        }
      }

      // Calculate price change
      const priceNum = Number(formatEther(price));
      const prevPriceNum = Number(formatEther(prevPrice));
      const priceChange =
        prevPriceNum > 0 ? ((priceNum - prevPriceNum) / prevPriceNum) * 100 : 0;

      const response = {
        success: true,
        data: {
          name,
          symbol: ticker,
          totalSupply: Number(formatEther(supply)),
          holderCount,
          price: priceNum,
          marketCap: Number(formatEther(marketCap)),
          volume24h: Number(formatEther(volume24H)),
          tvl: Number(formatEther(liquidity)),
          priceChange24h: priceChange,
        },
      };

      return NextResponse.json(response);
    } catch (dataError) {
      console.error("Error processing token data:", dataError);
      return NextResponse.json(
        {
          error: "Data processing error",
          details:
            dataError instanceof Error
              ? dataError.message
              : "Unknown data error",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in BaseScan API:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch token data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
