"use client";

import { GradientButton } from "@/components/ui/button";
import { DataTableTransactions } from "@/components/data-table-transactions";
import { Price } from "@/components/Price";
import { ENVS } from "@/configuration";
import { IModel } from "@/lib/interface";
import axios from "axios";
import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useMediaQuery } from "react-responsive";
import { formatEther, zeroAddress } from "viem";
import SwapInterface from "@/components/swap/SwapInterface";
import TokenDataBox from "@/components/swap/TokenDataBox";
import DeveloperBox from "@/components/swap/DeveloperBox";
import ConvertTokens from "@/components/swap/ConvertTokens";
import { formatCurrency } from "@/lib/numbers";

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

type TokenHolder = {
  TokenHolderAddress: string;
  TokenHolderQuantity: string;
  isGraduated?: boolean; // Track if this holder is from graduated token
};

export default function CreatorModelPage({
  params: { creator, model },
}: {
  params: { creator: string; model: string };
}) {
  const [error, setError] = useState<string | null>(null);
  const [tokenAddress, setTokenAddress] = useState<string>(zeroAddress);
  const [agentTokenAddress, setAgentTokenAddress] =
    useState<string>(zeroAddress);
  const [isGraduated, setIsGraduated] = useState<boolean>(false);
  const [ticker, setTicker] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState<string | null>(null);
  const [modelData, setModelData] = useState<IModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();
  const [singularityProgressBarValue, setSingularityProgressBarValue] =
    useState<number>(0);

  const isMobile = useMediaQuery({ maxWidth: 767 });

  // Get token details from model name
  const getTokenDetails = async () => {
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/tokenDetails/${creator}/${model}`
      );
      const matchingToken = response.data;

      if (matchingToken) {
        // Set the token address
        setTokenAddress(matchingToken.contractAddress);
        setAgentTokenAddress(matchingToken.AgentToken);
        setIsGraduated(matchingToken.isGraduated);

        console.log("Found matching token data:", matchingToken);
        // Use symbol or id for ticker, with fallback to model name
        const tickerValue = matchingToken.symbol || matchingToken.id || model;
        setTicker(tickerValue);
        // Use name or id for token name, with fallback to model name
        const nameValue = matchingToken.name || matchingToken.id || model;
        setTokenName(nameValue);
        console.log("Set token metadata:", {
          ticker: tickerValue,
          name: nameValue,
        });
      } else {
        // Fallback to model name if no matching token found
        console.log("No matching token found, using fallback values");
        setTicker(model);
        setTokenName(model);
      }
    } catch (err) {
      console.error("🚨 Failed to resolve token address:", err);
      // Fallback to model name in case of error
      setTicker(model);
      setTokenName(model);
    }
  };

  const parseValueWithSuffix = (value: string | undefined | null): number => {
    if (!value || typeof value !== "string") return 0;
    const numStr = value.replace(/[^0-9.]/g, "");
    const num = parseFloat(numStr);
    if (isNaN(num)) return 0;

    if (value.toLowerCase().indexOf("k") !== -1) return num * 1000;
    if (value.toLowerCase().indexOf("m") !== -1) return num * 1000000;
    if (value.toLowerCase().indexOf("b") !== -1) return num * 1000000000;
    return num;
  };

  // Helper to parse token details
  const parseTokenDetails = (matchingToken: any) => {
    const marketCapValue = parseValueWithSuffix(
      matchingToken.marketCap || matchingToken.MarketCap
    );
    const tvlValue = parseValueWithSuffix(matchingToken.TVL);
    const volumeValue = parseValueWithSuffix(matchingToken.volume24h);

    return {
      Price: parseFloat(matchingToken.priceInUSD || matchingToken.Price || 0),
      priceInPaca: parseFloat(matchingToken.priceInPaca || 0),
      MarketCap: marketCapValue,
      hrChg24: parseFloat(matchingToken.hrChg24?.replace("%", "") || 0),
      TVL: tvlValue,
      Volume: volumeValue,
      Holders: parseInt(matchingToken.Holders),
      TotalSupply: matchingToken.TotalSupply,
      CirculatingSupply: matchingToken.CirculatingSupply,
    };
  };

  const fetchModelData = async (modelId: string) => {
    const response = await fetch(
      `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
    );
    if (!response.ok)
      throw new Error(`Failed to fetch model data: ${response.status}`);
    const data = await response.json();
    if (!data.model) throw new Error("Model not found");
    return data.model;
  };

  const fetchTokenData = async (tokenAddress: string) => {
    const tokenResponse = await fetch(`${ENVS.API_URL}/tokens`);
    if (!tokenResponse.ok)
      throw new Error(`Token API response not OK: ${tokenResponse.status}`);
    const tokenData = await tokenResponse.json();
    return tokenData.find(
      (token: any) =>
        token.contractAddress?.toLowerCase() === tokenAddress.toLowerCase()
    );
  };

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch model data
      const modelId = `${creator}/${model}`;
      const modelObj = await fetchModelData(modelId);
      setModelData(modelObj);

      // Only fetch token data if we have the token address
      if (tokenAddress && tokenAddress !== zeroAddress) {
        fetchTokenGraduationStatus();
        const matchingToken = await fetchTokenData(tokenAddress);
        if (matchingToken) {
          setHolderCount(parseInt(matchingToken.Holders));
          setTokenDetail(parseTokenDetails(matchingToken));

          // Fetch accurate holder count immediately
          fetchAccurateHolderCount();
        } else {
          console.log("No matching token found for address:", tokenAddress);
        }
      } else {
        console.log("No token address available yet");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setError(error instanceof Error ? error.message : "Failed to fetch data");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTokenGraduationStatus = async (retryCount = 0) => {
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/graduation/${tokenAddress}`
      );
      setSingularityProgressBarValue(response.data.progress);
    } catch (error) {
      if (retryCount < 3) {
        // Retry up to 3 times
        fetchTokenGraduationStatus(retryCount + 1);
      } else {
        // Optionally set an error state here
        setError(
          "Failed to fetch token graduation progress. Please try again."
        );
      }
    }
  };

  const fetchAccurateHolderCount = async () => {
    if (!tokenAddress && !agentTokenAddress) return;

    try {
      // Create requests with address tracking
      const requests: Array<{
        promise: Promise<any>;
        address: string;
        isGraduated: boolean;
      }> = [];

      if (tokenAddress && tokenAddress !== zeroAddress) {
        requests.push({
          promise: axios.get(`${ENVS.API_URL}/tokens/holders/${tokenAddress}`, {
            params: { page: 1, offset: 1000 },
          }),
          address: tokenAddress,
          isGraduated: false,
        });
      }

      if (agentTokenAddress && agentTokenAddress !== zeroAddress) {
        requests.push({
          promise: axios.get(
            `${ENVS.API_URL}/tokens/holders/${agentTokenAddress}`,
            {
              params: { page: 1, offset: 1000 },
            }
          ),
          address: agentTokenAddress,
          isGraduated: true,
        });
      }

      if (requests.length === 0) return;

      const responses = await Promise.allSettled(
        requests.map((req) => req.promise)
      );

      // Merge holders from all responses
      const allHolders: TokenHolder[] = [];

      responses.forEach((result, index) => {
        if (result.status === "fulfilled") {
          const res = result.value;
          const requestInfo = requests[index];

          // Handle different response formats
          const holders = res.data?.holders || res.data || [];

          if (Array.isArray(holders) && holders.length > 0) {
            const holdersWithGraduation = holders.map((holder: any) => ({
              TokenHolderAddress: holder.TokenHolderAddress || holder.address,
              TokenHolderQuantity:
                holder.TokenHolderQuantity || holder.balance || "0",
              isGraduated: requestInfo.isGraduated,
            }));

            allHolders.push(...holdersWithGraduation);
          }
        } else {
          console.error(
            "Failed to fetch holders for",
            requests[index].address,
            result.reason
          );
        }
      });

      // Remove duplicates based on TokenHolderAddress
      const holderMap = new Map<string, TokenHolder>();

      allHolders.forEach((holder) => {
        const existing = holderMap.get(holder.TokenHolderAddress);
        if (!existing) {
          holderMap.set(holder.TokenHolderAddress, holder);
        } else {
          // If we have a duplicate, prefer the one with higher quantity or graduated status
          try {
            const existingQuantity = BigInt(existing.TokenHolderQuantity);
            const currentQuantity = BigInt(holder.TokenHolderQuantity);

            if (currentQuantity > existingQuantity || holder.isGraduated) {
              holderMap.set(holder.TokenHolderAddress, {
                ...holder,
                isGraduated: existing.isGraduated || holder.isGraduated,
              });
            }
          } catch (error) {
            console.error("Error comparing quantities:", error);
            // Keep existing if comparison fails
          }
        }
      });

      const uniqueHolders = Array.from(holderMap.values());

      // Update the holder count with the accurate merged count
      setHolderCount(uniqueHolders.length);
      console.log(
        `Updated holder count: ${uniqueHolders.length} unique holders from ${allHolders.length} total entries`
      );
    } catch (error) {
      console.error("Error fetching accurate holder count:", error);
    }
  };

  useEffect(() => {
    getTokenDetails();
  }, [creator, model]);

  useEffect(() => {
    if (tokenAddress !== zeroAddress) {
      fetchData();
    }
  }, [tokenAddress]);

  const displayTokenAddress = isGraduated ? agentTokenAddress : tokenAddress;
  const huggingFaceUrl = `https://huggingface.co/${creator}/${model}`;

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <div className="text-center p-8 max-w-2xl">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-white mx-auto mb-8"></div>
          {!tokenAddress && (
            <>
              <p className="font-bold text-3xl mb-4">
                Your AI Model Token is Almost Here!
              </p>
              <p className="text-xl mb-6 text-white/80">
                The creation process is underway...
                <br />
                In less than 10 minutes, your tokenized AI model will be live
                and tradable on the blockchain.
              </p>
              <p className="text-lg text-white/60">
                Please wait while we prepare your model page...
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-full flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!modelData) {
    return <div>No model data found</div>;
  }

  if (isMobile) {
    return (
      <div
        className={`flex flex-col gap-4 max-w-full min-h-screen w-full mx-auto mt-24 p-4
          border-white/20 border-[3px] rounded-lg h-fit backdrop-blur-md`}
      >
        <HeaderSection
          modelData={modelData}
          tokenDetail={tokenDetail}
          displayTokenAddress={displayTokenAddress}
          ticker={ticker}
          huggingFaceUrl={huggingFaceUrl}
          singularityProgressBarValue={singularityProgressBarValue}
        />
        <ChartSection
          tokenAddress={tokenAddress}
          ticker={ticker}
          tokenName={tokenName}
        />
        <TokenDataBox tokenDetail={tokenDetail} holderCount={holderCount} />
        <SwapInterface
          modelData={modelData}
          tokenAddress={tokenAddress}
          agentTokenAddress={agentTokenAddress}
          isGraduated={isGraduated}
          tokenDetail={tokenDetail}
          ticker={ticker}
        />
        <ConvertTokens
          modelData={modelData}
          tokenAddress={tokenAddress}
          agentTokenAddress={agentTokenAddress}
          isGraduated={isGraduated}
          tokenDetail={tokenDetail}
          ticker={ticker}
          singularityProgressBarValue={singularityProgressBarValue}
        />
        <MetricsSection modelData={modelData} />
        <TabSection
          modelData={modelData}
          tokenAddress={tokenAddress}
          isGraduated={isGraduated}
          agentTokenAddress={agentTokenAddress}
          holderCount={holderCount}
          isMobile={isMobile}
        />
        <DeveloperBox modelData={modelData} tokenAddress={tokenAddress} />

        <Toaster position={isMobile ? "top-center" : "bottom-right"} />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-row gap-4 max-w-full min-h-screen w-full mx-auto mt-32`}
    >
      {/* Left Column */}
      <div className="flex flex-col gap-4 p-4 md:p-8 border-white/20 border-[4px] md:border rounded-md w-full h-fit lg:w-9/12 backdrop-blur-md">
        <HeaderSection
          modelData={modelData}
          tokenDetail={tokenDetail}
          displayTokenAddress={displayTokenAddress}
          ticker={ticker}
          huggingFaceUrl={huggingFaceUrl}
          singularityProgressBarValue={singularityProgressBarValue}
        />
        <ChartSection
          tokenAddress={tokenAddress}
          ticker={ticker}
          tokenName={tokenName}
        />
        <MetricsSection modelData={modelData} />
        <TabSection
          modelData={modelData}
          tokenAddress={tokenAddress}
          isGraduated={isGraduated}
          agentTokenAddress={agentTokenAddress}
          holderCount={holderCount}
          isMobile={isMobile}
        />
      </div>

      {/* Right Column */}
      <div className="flex flex-col gap-4 w-full lg:w-3/12">
        <SwapInterface
          modelData={modelData}
          tokenAddress={tokenAddress}
          agentTokenAddress={agentTokenAddress}
          isGraduated={isGraduated}
          tokenDetail={tokenDetail}
          ticker={ticker}
        />
        <ConvertTokens
          modelData={modelData}
          tokenAddress={tokenAddress}
          agentTokenAddress={agentTokenAddress}
          isGraduated={isGraduated}
          tokenDetail={tokenDetail}
          ticker={ticker}
          singularityProgressBarValue={singularityProgressBarValue}
        />
        <TokenDataBox tokenDetail={tokenDetail} holderCount={holderCount} />
        <DeveloperBox modelData={modelData} tokenAddress={tokenAddress} />
      </div>

      <Toaster position={isMobile ? "top-center" : "bottom-right"} />
    </div>
  );
}

// Helper Components
const HeaderSection = ({
  modelData,
  tokenDetail,
  displayTokenAddress,
  ticker,
  huggingFaceUrl,
  singularityProgressBarValue,
}: {
  modelData: IModel;
  tokenDetail: TokenDetail | undefined;
  displayTokenAddress: string;
  ticker: string | null;
  huggingFaceUrl: string;
  singularityProgressBarValue: number;
}) => {
  const raw = singularityProgressBarValue;
  const floored = Math.floor(raw * 100) / 100;
  const display = Math.min(floored, 100);
  return (
    <div className="flex flex-col w-full p-4 rounded-lg">
      <div className="flex flex-col md:flex-row items-stretch justify-between gap-4">
        {/* Left side with image and info */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-6">
          {/* Image Column */}
          <div className="flex justify-center md:justify-start">
            <img
              src={modelData?.authorData?.avatarUrl || "/default-avatar.png"}
              className={`w-[128px] h-[128px] md:w-[96px] md:h-[96px] rounded-full bg-white`}
              alt={modelData?.id || "Model"}
            />
          </div>

          {/* Info Column */}
          <div className="flex flex-col items-center md:items-start">
            <div className="flex flex-col items-center md:items-start">
              <span className="text-2xl font-bold text-center md:text-left">
                {ticker}
              </span>
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 mt-2">
                <div className="flex items-center gap-2 text-xs md:text-[14px] font-regular text-[#fff] bg-[#252525] rounded-md px-2 py-1 md:px-3 md:py-1.5">
                  <span className="truncate max-w-[80px] md:max-w-[120px]">
                    {displayTokenAddress?.slice(0, 6)}...
                    {displayTokenAddress?.slice(-4)}
                  </span>
                  {/* Copy Button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      navigator.clipboard.writeText(displayTokenAddress);
                      toast.success("Copied Token Address", {
                        style: { background: "#22c55e", color: "#fff" },
                        duration: 3000,
                      });
                    }}
                    className="hover:bg-white/10 rounded p-0.5"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect
                        x="9"
                        y="9"
                        width="13"
                        height="13"
                        rx="2"
                        ry="2"
                      ></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={huggingFaceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View on Hugging Face"
                  >
                    <img
                      src="/huggingface.svg"
                      alt="Hugging Face"
                      className="w-6 h-6 scale-100 transition-transform hover:scale-110"
                    />
                  </a>
                  {display >= 100 &&
                    displayTokenAddress &&
                    displayTokenAddress !== zeroAddress && (
                      <>
                        <a
                          href={`https://dexscreener.com/base/${displayTokenAddress}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="View on DexScreener"
                          className="flex items-center justify-center w-6 h-6 bg-[#252525] rounded hover:bg-[#333333] transition-colors"
                        >
                          <span className="text-white text-xs font-bold">
                            DX
                          </span>
                        </a>
                        <a
                          href={`https://app.uniswap.org/#/tokens/base/${displayTokenAddress}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Trade on Uniswap"
                          className="flex items-center justify-center w-6 h-6 bg-[#FF007A] rounded hover:bg-[#E6006E] transition-colors"
                        >
                          <span className="text-white text-xs font-bold">
                            UNI
                          </span>
                        </a>
                      </>
                    )}
                </div>
                {tokenDetail?.hrChg24 !== undefined && (
                  <p
                    className={`font-bold text-lg ${
                      tokenDetail.hrChg24 > 0
                        ? "text-[#4CAF50]"
                        : tokenDetail.hrChg24 < 0
                          ? "text-[#FF6B6B]"
                          : "text-[#ffffff95]"
                    }`}
                  >
                    {tokenDetail.hrChg24 >= 0 ? "+" : ""}
                    {tokenDetail.hrChg24}%
                  </p>
                )}
              </div>
            </div>

            {/* Progress Bar - Responsive */}
            <div className="flex items-center justify-center md:justify-start mt-2 gap-2 w-full">
              {(() => {
                // Round down to 2 decimals, clamp to 100
                const raw = singularityProgressBarValue;
                const floored = Math.floor(raw * 100) / 100;
                const display = Math.min(floored, 100);

                return (
                  <>
                    {display >= 100 ? (
                      <span>Singularity Achieved</span>
                    ) : (
                      <>
                        <span className="text-xs md:text-sm text-[#666666]">
                          {display}%
                        </span>
                        <div className="flex-grow bg-[#484848] h-2 rounded-full">
                          <div
                            className="bg-[#019701] h-2 rounded-full"
                            style={{ width: `${display}%` }}
                          />
                        </div>
                        <span className="text-xs md:text-sm text-[#666666]">
                          100%
                        </span>
                      </>
                    )}
                    <div className="flex items-center gap-1 md:gap-2">
                      {/* Singularity Icon */}
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                          fill={display >= 100 ? "#019701" : "#666666"}
                        />
                      </svg>
                      <div className="relative group">
                        {/* Info Icon */}
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="cursor-pointer"
                        >
                          <circle cx="12" cy="12" r="10" fill="#484848" />
                          <text
                            x="12"
                            y="16"
                            textAnchor="middle"
                            fontSize="12"
                            fill="#fff"
                          >
                            i
                          </text>
                        </svg>
                        <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 bg-[#222] text-white text-xs rounded-lg shadow-lg p-3 z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200 border border-[#484848]">
                          Once a model reaches 100% by raising enough PACA, it
                          will have a Liquidity Pool created automatically on
                          Uniswap, the Model creator will also be refunded their
                          holding fee at this point
                        </div>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Prices */}
        <div className="flex flex-row items-center justify-center gap-2 md:gap-6 mt-4 md:mt-0">
          <div className="bg-[#151515] border-[3px] border-[#333333] rounded-xl px-4 py-3 w-full flex flex-col items-center justify-center">
            <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
              <Price value={Number(tokenDetail?.priceInPaca)} />
            </div>
            <div className="text-[#999999] text-xl font-bold">Price PACA</div>
          </div>
          <div className="bg-[#151515] border-[3px] border-[#333333] rounded-xl px-4 py-3 w-full flex flex-col items-center justify-center">
            <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
              $<Price value={Number(tokenDetail?.Price)} />
            </div>
            <div className="text-[#999999] text-xl font-bold">Price USD</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChartSection = ({
  tokenAddress,
  ticker,
  tokenName,
}: {
  tokenAddress: string;
  ticker: string | null;
  tokenName: string | null;
}) => {
  const TradingViewChart = React.useMemo(
    () =>
      dynamic(
        () =>
          import("@/components/TradingViewChart")
            .then((mod) => mod.default)
            .catch((err) => {
              console.error("Error loading TradingViewChart:", err);
              return () => <div>Error loading chart</div>;
            }),
        {
          ssr: false,
          loading: () => (
            <div className="w-full h-[400px] flex items-center justify-center bg-[#151515] rounded-lg">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
            </div>
          ),
        }
      ),
    []
  );

  if (!tokenAddress || tokenAddress === zeroAddress) {
    return (
      <div className="w-full bg-[#151515] rounded-lg overflow-hidden h-[400px] md:h-[600px] flex items-center justify-center">
        <div className="text-[#666666]">Waiting for token address...</div>
      </div>
    );
  }

  if (!ticker) {
    return (
      <div className="w-full bg-[#151515] rounded-lg overflow-hidden h-[400px] md:h-[600px] flex items-center justify-center">
        <div className="text-[#666666]">Waiting for token data...</div>
      </div>
    );
  }

  const displayName = tokenName || ticker;

  return (
    <div className="flex flex-col w-full mt-4 mb-6">
      <div className="w-full bg-[#151515] rounded-lg overflow-hidden h-[400px] md:h-[600px]">
        <TradingViewChart
          tokenAddress={tokenAddress}
          tokenSymbol={ticker}
          tokenName={displayName}
        />
      </div>
    </div>
  );
};

const MetricsSection = ({ modelData }: { modelData: IModel }) => {
  const MetricItem = ({
    label,
    value,
  }: {
    label: string;
    value: string | number;
  }) => (
    <div
      className={`flex flex-col items-center text-lg md:items-start w-full md:w-auto text-center`}
    >
      <span className="text-white/50">{label}</span>
      <span className="truncate w-full">{value}</span>
    </div>
  );

  return (
    <>
      <p className="text-white/50 text-lg md:text-xl text-center md:text-left font-bold mb-2">
        Hugging Face Metrics
      </p>
      <div
        className={`bg-[#151515] border border-white/20 rounded-md p-4 grid grid-cols-3 gap-4 md:flex md:flex-row md:justify-between`}
      >
        <MetricItem
          label="Downloads"
          value={modelData?.downloads?.toLocaleString() || "0"}
        />
        <MetricItem
          label="Last Modified"
          value={
            modelData?.lastModified
              ? new Date(modelData.lastModified).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "Unknown"
          }
        />
        <MetricItem
          label="Likes"
          value={modelData?.likes?.toLocaleString() || "0"}
        />
        <MetricItem label="Author" value={modelData?.author || "Unknown"} />
        <MetricItem label="Id" value={modelData?.id || "Unknown"} />
        <MetricItem label="Category" value={modelData?.pipeline_tag || "N/A"} />
      </div>
    </>
  );
};

const TabSection = ({
  isMobile,
  holderCount,
  modelData,
  tokenAddress,
  isGraduated,
  agentTokenAddress,
}: {
  isMobile: boolean;
  holderCount: number;
  modelData: IModel;
  tokenAddress: string;
  isGraduated: boolean;
  agentTokenAddress: string;
}) => {
  const [activeSection, setActiveSection] = React.useState<
    "transactions" | "holders"
  >("transactions");
  const [holders, setHolders] = React.useState<TokenHolder[]>([]);
  const [totalHolders, setTotalHolders] = React.useState(holderCount);

  const [holderLoading, setHolderLoading] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const offset = 20;

  useEffect(() => {
    console.log("TabSection useEffect triggered:", {
      activeSection,
      tokenAddress,
      agentTokenAddress,
      page,
    });

    if (activeSection === "holders" && (tokenAddress || agentTokenAddress)) {
      setHolderLoading(true);

      // Create requests with address tracking
      const requests: Array<{
        promise: Promise<any>;
        address: string;
        isGraduated: boolean;
      }> = [];

      if (tokenAddress && tokenAddress !== zeroAddress) {
        requests.push({
          promise: axios.get(`${ENVS.API_URL}/tokens/holders/${tokenAddress}`, {
            params: { page: 1, offset: 1000 },
          }),
          address: tokenAddress,
          isGraduated: false,
        });
      }

      if (agentTokenAddress && agentTokenAddress !== zeroAddress) {
        requests.push({
          promise: axios.get(
            `${ENVS.API_URL}/tokens/holders/${agentTokenAddress}`,
            {
              params: { page: 1, offset: 1000 },
            }
          ),
          address: agentTokenAddress,
          isGraduated: true,
        });
      }

      if (requests.length === 0) {
        setHolders([]);
        setHolderLoading(false);
        return;
      }

      Promise.allSettled(requests.map((req) => req.promise))
        .then((responses) => {
          // Merge holders from all responses
          const allHolders: TokenHolder[] = [];

          responses.forEach((result, index) => {
            if (result.status === "fulfilled") {
              const res = result.value;
              const requestInfo = requests[index];

              // Handle different response formats
              const holders = res.data?.holders || res.data || [];

              if (Array.isArray(holders) && holders.length > 0) {
                const holdersWithGraduation = holders.map((holder: any) => ({
                  TokenHolderAddress:
                    holder.TokenHolderAddress || holder.address,
                  TokenHolderQuantity:
                    holder.TokenHolderQuantity || holder.balance || "0",
                  isGraduated: requestInfo.isGraduated,
                }));

                allHolders.push(...holdersWithGraduation);
              }
            } else {
              console.error(
                "Failed to fetch holders for",
                requests[index].address,
                result.reason
              );
            }
          });

          // Remove duplicates based on TokenHolderAddress, keeping graduated status
          const holderMap = new Map<string, TokenHolder>();

          allHolders.forEach((holder) => {
            const existing = holderMap.get(holder.TokenHolderAddress);
            if (!existing) {
              holderMap.set(holder.TokenHolderAddress, holder);
            } else {
              // If we have a duplicate, prefer the one with higher quantity or graduated status
              try {
                const existingQuantity = BigInt(existing.TokenHolderQuantity);
                const currentQuantity = BigInt(holder.TokenHolderQuantity);

                if (currentQuantity > existingQuantity || holder.isGraduated) {
                  holderMap.set(holder.TokenHolderAddress, {
                    ...holder,
                    isGraduated: existing.isGraduated || holder.isGraduated,
                  });
                }
              } catch (error) {
                console.error("Error comparing quantities:", error);
                // Keep existing if comparison fails
              }
            }
          });

          const uniqueHolders = Array.from(holderMap.values());

          // Sort by quantity (highest first)
          const sortedHolders = uniqueHolders.sort((a, b) => {
            try {
              const aNum = BigInt(a.TokenHolderQuantity);
              const bNum = BigInt(b.TokenHolderQuantity);
              return bNum > aNum ? 1 : bNum < aNum ? -1 : 0;
            } catch (error) {
              console.error("Error sorting holders:", error);
              return 0;
            }
          });

          setTotalHolders(sortedHolders.length);

          // Implement client-side pagination
          const startIndex = (page - 1) * offset;
          const endIndex = startIndex + offset;
          const paginatedHolders = sortedHolders.slice(startIndex, endIndex);

          setHolders(paginatedHolders);
          console.log(
            `Loaded ${paginatedHolders.length} holders for page ${page}, total: ${sortedHolders.length}`
          );
        })
        .catch((error) => {
          console.error("Error in Promise.allSettled:", error);
          setHolders([]);
          setTotalHolders(0);
        })
        .finally(() => {
          setHolderLoading(false);
        });
    }
  }, [activeSection, tokenAddress, agentTokenAddress, page]);

  // Update totalHolders when holderCount changes
  useEffect(() => {
    setTotalHolders(holderCount);
  }, [holderCount]);

  // Reset page to 1 when token addresses change
  useEffect(() => {
    setPage(1);
  }, [tokenAddress, agentTokenAddress]);

  const goToNextPage = () => setPage((p) => p + 1);
  const goToPreviousPage = () => setPage((p) => Math.max(1, p - 1));

  return (
    <div className="flex flex-col mt-5 w-full">
      <div className="flex flex-row gap-2 md:gap-4 overflow-x-auto pb-2">
        {[
          { id: "transactions", label: "Transactions" },
          {
            id: "holders",
            label: `Holders${isMobile ? "" : ` (${totalHolders})`}`,
          },
        ].map((tab) => (
          <GradientButton
            key={tab.id}
            isActive={tab.id === activeSection ? true : false}
            onClick={() => setActiveSection(tab.id as any)}
            name={tab.label}
          />
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6 border-opacity-20 bg-[#151515]  border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
        {activeSection === "holders" && (
          <div className="text-white ">
            {holderLoading ? (
              <div className="h-64 w-full flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
              </div>
            ) : (
              <>
                {/* Holders Header */}
                <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#333333]">
                  <span className="text-lg font-semibold text-white">
                    Total Holders: {totalHolders}
                  </span>
                  <div className="flex items-center gap-2 text-sm text-[#CCCCCC]">
                    <div className="flex items-center gap-1"></div>
                  </div>
                </div>

                {/* Scrollable Holders List */}
                <div className="max-h-[400px] md:max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#444444] scrollbar-track-[#222222]">
                  <div className="space-y-2">
                    {holders.map((holder, index) => (
                      <div
                        key={`${holder.TokenHolderAddress}-${index}`}
                        className="flex justify-between items-center p-3 bg-[#222222] hover:bg-[#2A2A2A] rounded-lg border border-[#333333] transition-colors duration-200"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <a
                            href={`https://basescan.org/address/${holder.TokenHolderAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm md:text-base text-blue-400 hover:text-blue-300 font-mono truncate transition-colors duration-200 underline hover:no-underline"
                          >
                            {holder.TokenHolderAddress.slice(0, 6)}...
                            {holder.TokenHolderAddress.slice(-4)}
                          </a>

                          {/* Copy Button */}
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              navigator.clipboard.writeText(
                                holder.TokenHolderAddress
                              );
                              toast.success("Copied address", {
                                style: {
                                  background: "#22c55e",
                                  color: "#fff",
                                },
                                duration: 2000,
                              });
                            }}
                            className="hover:bg-white/10 rounded p-1 opacity-50 hover:opacity-100 transition-opacity"
                          >
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="text-[#CCCCCC]"
                            >
                              <rect
                                x="9"
                                y="9"
                                width="13"
                                height="13"
                                rx="2"
                                ry="2"
                              ></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                          </button>

                          {/* Graduated Token Indicator */}
                          {holder.isGraduated && (
                            <div className="relative group">
                              <div className="w-5 h-5 bg-[#4CAF50] rounded-full flex items-center justify-center text-white text-xs font-bold cursor-pointer">
                                G
                              </div>
                              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 z-50">
                                <div className="bg-[#1A1A1A] text-white text-xs rounded-lg py-2 px-3 border border-[#4CAF50] shadow-lg whitespace-nowrap">
                                  Graduated Token Holder
                                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-[#4CAF50]"></div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="text-right">
                          <span className="text-sm md:text-base text-white font-semibold">
                            {formatCurrency(
                              formatEther(BigInt(holder.TokenHolderQuantity))
                            )}
                          </span>
                          <div className="text-xs text-[#CCCCCC]">tokens</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pagination */}
                <div className="flex justify-between items-center mt-6 pt-4 border-t border-[#333333]">
                  <button
                    onClick={goToPreviousPage}
                    disabled={page === 1 || holderLoading}
                    className="px-4 py-2 bg-[#333333] hover:bg-[#404040] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 text-sm md:text-base"
                  >
                    Previous
                  </button>
                  <span className="text-sm md:text-base text-[#CCCCCC] font-medium">
                    Page {page}
                  </span>
                  <button
                    onClick={goToNextPage}
                    disabled={page * offset >= totalHolders || holderLoading}
                    className="px-4 py-2 bg-[#333333] hover:bg-[#404040] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 text-sm md:text-base"
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        {activeSection === "transactions" && (
          <DataTableTransactions
            contractAddress={isGraduated ? agentTokenAddress : tokenAddress}
            showAllUsers={true}
          />
        )}
      </div>
    </div>
  );
};
