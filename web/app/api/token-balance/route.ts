import { NextResponse } from "next/server";
import { ENVS } from "@/configuration";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get("tokenAddress");
  const userAddress = searchParams.get("userAddress");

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
      apiKey: process.env.NEXT_PUBLIC_BASESCAN_API_KEY ? "Present" : "Missing"
    });

    // Construct Etherscan V2 API URL for token balance
    const balanceUrl = new URL("https://api.etherscan.io/v2/api");
    balanceUrl.searchParams.set("chainid", "8453"); // Base chain ID
    balanceUrl.searchParams.set("module", "account");
    balanceUrl.searchParams.set("action", "tokenbalance");
    balanceUrl.searchParams.set("contractaddress", tokenAddress);
    balanceUrl.searchParams.set("address", userAddress);
    balanceUrl.searchParams.set("tag", "latest");
    balanceUrl.searchParams.set("apikey", process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "");

    console.log("Fetching from Etherscan V2:", balanceUrl.toString().replace(process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "", "[HIDDEN]"));

    // Fetch token balance
    const balanceResponse = await fetch(balanceUrl.toString());
    if (!balanceResponse.ok) {
      throw new Error(`Etherscan V2 API error: ${balanceResponse.statusText}`);
    }

    const balanceData = await balanceResponse.json();
    console.log("Balance response:", balanceData);

    if (balanceData.status !== "1" || !balanceData.result) {
      throw new Error(`Etherscan V2 API error: ${balanceData.message || "Invalid response format"}`);
    }

    // Get token info using Etherscan V2 API
    const tokenInfoUrl = new URL("https://api.etherscan.io/v2/api");
    tokenInfoUrl.searchParams.set("chainid", "8453"); // Base chain ID
    tokenInfoUrl.searchParams.set("module", "token");
    tokenInfoUrl.searchParams.set("action", "tokeninfo");
    tokenInfoUrl.searchParams.set("contractaddress", tokenAddress);
    tokenInfoUrl.searchParams.set("apikey", process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "");

    console.log("Fetching token info from Etherscan V2");

    const tokenInfoResponse = await fetch(tokenInfoUrl.toString());
    if (!tokenInfoResponse.ok) {
      throw new Error(`Etherscan V2 API error: ${tokenInfoResponse.statusText}`);
    }

    const tokenInfoData = await tokenInfoResponse.json();
    console.log("Token info response:", tokenInfoData);

    if (tokenInfoData.status !== "1" || !tokenInfoData.result || !Array.isArray(tokenInfoData.result) || !tokenInfoData.result[0]) {
      throw new Error(`Etherscan V2 API error: ${tokenInfoData.message || "Invalid token info format"}`);
    }

    const tokenInfo = tokenInfoData.result[0];
    const decimals = parseInt(tokenInfo.decimals || "18"); // Default to 18 if not provided
    const symbol = tokenInfo.symbol || "UNKNOWN";

    // Validate the response data
    if (isNaN(decimals)) {
      throw new Error("Invalid decimals value received from API");
    }

    const value = balanceData.result;
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
      throw new Error("Invalid balance value received from API");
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
      userAddress
    });

    return NextResponse.json(
      { 
        error: "Failed to fetch token balance", 
        details: (error as Error).message,
        tokenAddress,
        userAddress 
      },
      { status: 500 }
    );
  }
} 