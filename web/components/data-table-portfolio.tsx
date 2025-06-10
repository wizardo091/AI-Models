"use client";

import { Button } from "@/components/ui/button";
import { ENVS } from "@/configuration";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PrimaryButton from "./PrimaryButton";
import SecondaryButton from "./SecondaryButton";

type Item = {
  priceInPaca: string;
  priceInUSD: string;
  MarketCap: string;
  Token: string;
  symbol: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
  Singularity?: string;
  tokenAge?: number;
  balance?: string;
  price?: string;
  usdValue?: string;
};

export function DataTablePortfolio({
  address,
  filterAuthor,
}: {
  address: string;
  filterAuthor?: string;
}) {
  const router = useRouter();
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTokenList = async () => {
    try {
      setLoading(true);
      const apiUrl = `${ENVS.API_URL}/portfolio/getHolding?address=${address}`;
      console.log("Fetching tokens from:", apiUrl);

      const response = await fetch(apiUrl);
      if (!response.ok) {
        const errorText = await response.text();
        console.error("API response not OK:", response.status, errorText);
        throw new Error(
          `Failed to fetch tokens: ${response.status} ${errorText}`
        );
      }

      const tokens = await response.json();
      console.log("tokens received:", tokens.data.portfolioItems);
      let tokenList = tokens.data.portfolioItems;
      const filteredTokens = tokenList.filter((token: Item) => {
        const match = token.website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
        if (match) {
          const creator = match[1];
          return !filterAuthor || creator === filterAuthor;
        }
        return true;
      });
      console.log("filteredTokens received:", filteredTokens);
      setTokenList(filteredTokens);
    } catch (error) {
      console.error("Error fetching tokens:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenList();
    const interval = setInterval(fetchTokenList, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const formatBalance = (balance: string | number) => {
    const numBalance =
      typeof balance === "string" ? parseFloat(balance) : balance;
    if (isNaN(numBalance)) return "0";

    if (numBalance >= 1_000_000_000) {
      return `${(numBalance / 1_000_000_000).toFixed(2)}B`;
    } else if (numBalance >= 1_000_000) {
      return `${(numBalance / 1_000_000).toFixed(2)}M`;
    } else if (numBalance >= 1_000) {
      return `${(numBalance / 1_000).toFixed(2)}K`;
    } else {
      return numBalance.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
    }
  };

  const getModelInfo = (token: Item) => {
    const fullName = token.Token;
    const model = fullName.replace("model ", "");
    const website = token.website || "";

    let creator = model.split("-")[0];
    let modelName = model;

    if (website) {
      const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
      if (match) {
        creator = match[1];
        modelName = match[2];
      }
    }

    return { creator, modelName, fullModel: model };
  };

  if (loading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FFFFFF50]">
          Loading tokens...
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4 mb-8">
        <div className="flex gap-4 mt-10">
          <PrimaryButton name="Portfolio Page" />
          <SecondaryButton name="Transaction History" buttonDisabled />
          <SecondaryButton name="Models Created" buttonDisabled />
        </div>
        <SecondaryButton name="Find More Models" />
      </div>

      {/* Model Cards Grid */}
      <div className="flex flex-row flex-wrap gap-4 w-full overflow-x-auto">
        {tokenList.map((token, index) => {
          const { creator, modelName, fullModel } = getModelInfo(token);
          const change = token.hrChg24 || "+36.25%";
          const isPositive = parseFloat(change.replace("%", "")) > 0;

          return (
            <div
              key={index}
              className="bg-[#FFFFFF04] min-w-[320px]  border border-[#3B3B3B] rounded-[8px] p-4 pb-0 px-0 backdrop-blur-[12px] hover:border-[#FFFFFF40] transition-all duration-300"
            >
              {/* Price and Change */}
              <div className="flex items-center justify-between mb-4  border-b border-[#3B3B3B] pb-2 px-4">
                <div className="flex items-center gap-2">
                  <img src="/alpacaicon.svg" alt="icon" className="w-5 h-5" />
                  <span className="text-white text-[14px] font-bold">
                    {(() => {
                      const value = Number(token.priceInPaca);
                      const fixed = value.toFixed(20).replace(/\.?0+$/, "");
                      const parts = fixed.split(".");
                      if (parts.length === 2) {
                        const match = parts[1].match(/^(0+)([1-9]\d*)$/);
                        if (match) {
                          const significantDigits = match[2].slice(0, 5);
                          return (
                            <>
                              {parts[0]}.0
                              <sup>{match[1].length}</sup>
                              {significantDigits}
                            </>
                          );
                        }
                      }
                      return fixed;
                    })()}
                  </span>
                </div>
                <span
                  className={`text-[14px] font-medium ${isPositive ? "text-[#4CAF50]" : "text-[#FF5252]"}`}
                >
                  {change}
                </span>
              </div>
              <div className="px-4">
                {/* Model Avatar and Info */}
                <div className="flex flex-col items-center mb-6 ">
                  <img
                    src={token.imgurl}
                    alt={fullModel}
                    className="w-20 h-20 rounded-full mb-3"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
                    }}
                  />
                  <h3 className="text-white text-[16px] font-bold font-Ubuntu text-center leading-tight">
                    ${token.Token}
                  </h3>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[#FFFFFF50] text-[12px]">
                      {token.contractAddress?.slice(0, 6)}...
                      {token.contractAddress?.slice(-4)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        navigator.clipboard.writeText(token.contractAddress);
                      }}
                      className="p-1 rounded-md hover:bg-white/10"
                      title="Copy address"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-[#FFFFFF50]"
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
                </div>
              </div>
              <div className="">
                {/* Stats */}
                <div className="  ">
                  <div className="flex justify-between items-center px-4 border-b border-t pt-2 border-[#3B3B3B] pb-2">
                    <span className="text-[#fff] text-[14px]">USD Value</span>
                    <span className="text-white text-[14px] font-medium ">
                      $
                      {(() => {
                        const value = Number(token.priceInUSD);
                        const fixed = value.toFixed(20).replace(/\.?0+$/, "");
                        const parts = fixed.split(".");
                        if (parts.length === 2) {
                          const match = parts[1].match(/^(0+)([1-9]\d*)$/);
                          if (match) {
                            const significantDigits = match[2].slice(0, 5);
                            return (
                              <>
                                {parts[0]}.0
                                <sup>{match[1].length}</sup>
                                {significantDigits}
                              </>
                            );
                          }
                        }
                        return fixed;
                      })()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-4 border-b pt-2 border-[#3B3B3B] pb-2">
                    <span className="text-[#fff] text-[14px]">Holdings</span>
                    <span className="text-white text-[14px] font-medium">
                      {formatBalance(
                        token.balance || token.Holders || "300,000"
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-4 border-b border-[#3B3B3B] pb-2 pt-2">
                    <span className="text-[#fff] text-[14px]">Market Cap</span>
                    <span className="text-white text-[14px] font-medium">
                      {token.MarketCap || "$74,380.00"}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-center  w-full">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-1/3 border-[#FFFFFF20] border-0 border-r-[1px] rounded-none  text-white bg-transparent hover:bg-[#FFFFFF10] hover:text-white text-[12px] font-medium h-8"
                  >
                    Buy
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-1/3 border-[#FFFFFF20] border-0 border-r-[1px] rounded-none  text-white bg-transparent hover:bg-[#FFFFFF10] hover:text-white text-[12px] font-medium h-8"
                  >
                    Sell
                  </Button>
                  <Link href={`/${creator}/${modelName}`} className="w-1/3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full border-[#FFFFFF20] border-0 border-r-[1px] rounded-none  text-white bg-transparent hover:bg-[#FFFFFF10] hover:text-white text-[12px] font-medium h-8"
                    >
                      Info
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {tokenList.length === 0 && (
        <div className="text-center py-12">
          <div className="text-[#FFFFFF50] text-[18px] font-medium">
            No models found in your portfolio
          </div>
        </div>
      )}
    </div>
  );
}
