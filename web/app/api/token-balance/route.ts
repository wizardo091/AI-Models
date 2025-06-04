import { NextResponse } from "next/server";
import { ENVS } from "@/configuration";

// Helper function to delay execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper function to make API call with retries
async function fetchWithRetry(url: string, maxRetries: number = 3, initialDelay: number = 1000) {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      // Check for rate limit error
      if (data.message?.includes("rate limit") || data.message?.includes("Max rate limit reached")) {
        const delayTime = initialDelay * Math.pow(2, attempt); // Exponential backoff
        console.log(`Rate limit hit, retrying in ${delayTime}ms (attempt ${attempt + 1}/${maxRetries})`);
        await delay(delayTime);
        continue;
      }
      
      // Check for other API errors
      if (data.status !== "1" || !data.result) {
        throw new Error(`Etherscan V2 API error: ${data.message || "Invalid response format"}`);
      }
      
      return data;
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        const delayTime = initialDelay * Math.pow(2, attempt);
        console.log(`Request failed, retrying in ${delayTime}ms (attempt ${attempt + 1}/${maxRetries})`);
        await delay(delayTime);
      }
    }
  }
  
  throw lastError || new Error("All retry attempts failed");
}

// Add new function to get balance of specific address
async function getBalanceOfAddress(tokenAddress: string, address: string) {
  try {
    const balanceUrl = new URL("https://api.etherscan.io/v2/api");
    balanceUrl.searchParams.set("chainid", "8453"); // Base chain ID
    balanceUrl.searchParams.set("module", "account");
    balanceUrl.searchParams.set("action", "tokenbalance");
    balanceUrl.searchParams.set("contractaddress", tokenAddress);
    balanceUrl.searchParams.set("address", address);
    balanceUrl.searchParams.set("tag", "latest");
    balanceUrl.searchParams.set("apikey", process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "");

    const balanceData = await fetchWithRetry(balanceUrl.toString());
    return balanceData.result;
  } catch (error) {
    console.error("Error fetching balance for address:", error);
    return "0";
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get("tokenAddress");
  const userAddress = searchParams.get("userAddress");
  const subtractAddress = searchParams.get("subtractAddress"); // New parameter

  if (!tokenAddress || !userAddress) {
    return NextResponse.json(
      { error: "Token address and user address are required" },
      { status: 400 }
    );
  }

  try {
    // Log request parameters
    console.log("Fetching balance for:", {
      tokenAddress,
      userAddress,
      subtractAddress,
      apiKey: process.env.NEXT_PUBLIC_BASESCAN_API_KEY ? "Present" : "Missing"
    });

    // Get token info using Etherscan V2 API
    const tokenInfoUrl = new URL("https://api.etherscan.io/v2/api");
    tokenInfoUrl.searchParams.set("chainid", "8453"); // Base chain ID
    tokenInfoUrl.searchParams.set("module", "token");
    tokenInfoUrl.searchParams.set("action", "tokeninfo");
    tokenInfoUrl.searchParams.set("contractaddress", tokenAddress);
    tokenInfoUrl.searchParams.set("apikey", process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "");

    console.log("Fetching token info from Etherscan V2");

    // Fetch token info with retry logic
    const tokenInfoData = await fetchWithRetry(tokenInfoUrl.toString());
    console.log("Token info response:", tokenInfoData);

    if (!Array.isArray(tokenInfoData.result) || !tokenInfoData.result[0]) {
      throw new Error("Invalid token info format");
    }

    const tokenInfo = tokenInfoData.result[0];
    const decimals = parseInt(tokenInfo.decimals || "18"); // Default to 18 if not provided
    const symbol = tokenInfo.symbol || "UNKNOWN";

    // Validate the response data
    if (isNaN(decimals)) {
      throw new Error("Invalid decimals value received from API");
    }

    // Get user's balance
    const balanceUrl = new URL("https://api.etherscan.io/v2/api");
    balanceUrl.searchParams.set("chainid", "8453"); // Base chain ID
    balanceUrl.searchParams.set("module", "account");
    balanceUrl.searchParams.set("action", "tokenbalance");
    balanceUrl.searchParams.set("contractaddress", tokenAddress);
    balanceUrl.searchParams.set("address", userAddress);
    balanceUrl.searchParams.set("tag", "latest");
    balanceUrl.searchParams.set("apikey", process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "");

    console.log("Fetching from Etherscan V2:", balanceUrl.toString().replace(process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "", "[HIDDEN]"));

    // Fetch token balance with retry logic
    const balanceData = await fetchWithRetry(balanceUrl.toString());
    console.log("Balance response:", balanceData);

    let value = balanceData.result;
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
      throw new Error("Invalid balance value received from API");
    }

    // If subtractAddress is provided, subtract its balance from the total supply
    if (subtractAddress) {
      const subtractBalance = await getBalanceOfAddress(tokenAddress, subtractAddress);
      if (typeof subtractBalance === "string" && /^\d+$/.test(subtractBalance)) {
        // Subtract the balance from the total supply
        const totalSupply = BigInt(tokenInfo.totalSupply);
        const balanceToSubtract = BigInt(subtractBalance);
        const circulatingSupply = totalSupply - balanceToSubtract;
        value = circulatingSupply.toString();
      }
    }

    const response = {
      decimals,
      value,
      symbol,
    };

    console.log("Sending response:", response);
    return NextResponse.json(response);
  } catch (error) {
    console.error("Error details:", {
      message: (error as Error).message,
      stack: (error as Error).stack,
      tokenAddress,
      userAddress,
      subtractAddress
    });

    // Return a more detailed error response
    return NextResponse.json(
      { 
        error: "Failed to fetch token balance", 
        details: (error as Error).message,
        tokenAddress,
        userAddress,
        subtractAddress,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
} 