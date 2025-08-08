"use client";

import { Button, GradientDiv } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ENVS } from "@/configuration";
import { formatCurrency } from "@/lib/numbers";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Price } from "./Price";

type Item = {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
  Singularity?: string;
  isGraduated?: boolean;
  creator?: string;
  Models?: number; // Count of models for this creator
  volume24h: string;
};

export function DataTableOrganisations({
  filterAuthor,
}: {
  filterAuthor?: string;
}) {
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const navigate = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 20;

  // Sorting state
  type SortOption = "models" | "tvl" | "volume";
  const [sortBy, setSortBy] = useState<SortOption>("models");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  function extractCreator(token: Item): string {
    const website = token.website || "";
    const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
    if (match) return match[1];
    const name = token.Token || "";
    return name.replace("model ", "").split("-")[0];
  }

  function formatCurrencyWithDollar(value: number): string {
    if (value === 0) return "$0";
    if (value >= 1_000_000_000)
      return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    if (value < 100) return `$${value.toFixed(2)}`;
    return `$${Math.round(value)}`;
  }

  function processTokens(tokens: Item[]): Item[] {
    return tokens.map((token) => ({
      ...token,
      creator: extractCreator(token),
    }));
  }

  function extractUniqueCreators(tokens: Item[]): Item[] {
    const seen = new Map<string, Item>();
    for (const token of tokens) {
      if (!token.creator) continue;

      if (!seen.has(token.creator)) {
        // First time seeing this creator - initialize with current values
        const initialTVL =
          parseFloat((token.TVL || "0").replace(/[,$]/g, "")) || 0;
        const initialMarketCap =
          parseFloat((token.MarketCap || "0").replace(/[,$]/g, "")) || 0;
        const initialVolume =
          parseFloat((token.volume24h || "0").replace(/[,$]/g, "")) || 0;

        seen.set(token.creator, {
          creator: token.creator,
          Token: token.creator,
          MarketCap: formatCurrencyWithDollar(initialMarketCap),
          hrChg24: token.hrChg24 || "0%",
          imgurl: token.imgurl || "",
          TVL: formatCurrencyWithDollar(initialTVL),
          Holders: token.Holders || "0",
          contractAddress: token.contractAddress || "",
          website: token.website || "",
          Models: 1, // First model for this creator
          volume24h: formatCurrencyWithDollar(initialVolume),
        });
      } else {
        // Creator already exists - sum the values
        const existing = seen.get(token.creator)!;

        // Parse and sum TVL
        const existingTVL = parseFloat(existing.TVL.replace(/[,$]/g, "")) || 0;
        const currentTVL =
          parseFloat((token.TVL || "0").replace(/[,$]/g, "")) || 0;
        const totalTVL = existingTVL + currentTVL;

        // Parse and sum MarketCap
        const existingMarketCap =
          parseFloat(existing.MarketCap.replace(/[,$]/g, "")) || 0;
        const currentMarketCap =
          parseFloat((token.MarketCap || "0").replace(/[,$]/g, "")) || 0;
        const totalMarketCap = existingMarketCap + currentMarketCap;

        // Parse and sum Holders
        const existingHolders =
          parseFloat(existing.Holders.replace(/[,$]/g, "")) || 0;
        const currentHolders =
          parseFloat((token.Holders || "0").replace(/[,$]/g, "")) || 0;
        const totalHolders = existingHolders + currentHolders;

        // Parse and sum Volume24h
        const existingVolume =
          parseFloat(existing.volume24h.replace(/[,$]/g, "")) || 0;
        const currentVolume =
          parseFloat((token.volume24h || "0").replace(/[,$]/g, "")) || 0;
        const totalVolume = existingVolume + currentVolume;

        // Increment model count
        const modelCount = (existing.Models || 0) + 1;

        // Update the existing entry with summed values
        seen.set(token.creator, {
          ...existing,
          TVL: formatCurrencyWithDollar(totalTVL),
          MarketCap: formatCurrencyWithDollar(totalMarketCap),
          Holders: totalHolders.toString(),
          Models: modelCount,
          volume24h: formatCurrencyWithDollar(totalVolume),
        });
      }
    }
    return Array.from(seen.values());
  }
  const fetchTokenList = async () => {
    setLoading(true);
    setError(null);

    const apiUrl = `${ENVS.API_URL}/tokens`;

    try {
      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        cache: "no-cache",
        credentials: "omit",
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error:", response.status, errorText);
        setError(`Failed to fetch tokens: ${response.status}`);
        return;
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Unexpected content type:", contentType, text);
        setError(`Expected JSON but received: ${contentType}`);
        return;
      }

      const json = await response.json();
      const rawTokens = Array.isArray(json.value) ? json.value : json;
      if (!Array.isArray(rawTokens)) {
        throw new Error("Unexpected token format: not an array");
      }

      const processed = processTokens(rawTokens);

      const filtered = filterAuthor
        ? processed.filter((t) => t.creator === filterAuthor)
        : processed;

      const uniqueCreators = extractUniqueCreators(filtered);
      setTokenList(uniqueCreators);
    } catch (error) {
      console.error("Fetch error:", error);
      const msg = error instanceof Error ? error.message : String(error);
      if (window.location.protocol === "https:" && apiUrl.startsWith("http:")) {
        setError(`Mixed content error. Use HTTPS for: ${apiUrl}`);
      } else {
        setError(`Fetch failed: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenList();
  }, []);

  // Sorting logic
  const sortedTokens = useMemo(() => {
    const sorted = [...tokenList].sort((a, b) => {
      let valueA: number;
      let valueB: number;

      switch (sortBy) {
        case "models":
          valueA = a.Models || 0;
          valueB = b.Models || 0;
          break;
        case "tvl":
          valueA = parseFloat((a.TVL || "0").replace(/[$,]/g, "")) || 0;
          valueB = parseFloat((b.TVL || "0").replace(/[$,]/g, "")) || 0;
          break;
        case "volume":
          valueA = parseFloat((a.volume24h || "0").replace(/[$,]/g, "")) || 0;
          valueB = parseFloat((b.volume24h || "0").replace(/[$,]/g, "")) || 0;
          break;
        default:
          return 0;
      }

      return sortOrder === "desc" ? valueB - valueA : valueA - valueB;
    });
    return sorted;
  }, [tokenList, sortBy, sortOrder]);

  // Pagination logic
  const paginatedTokens = useMemo(() => {
    const startIndex = currentPage * itemsPerPage;
    return sortedTokens.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedTokens, currentPage, itemsPerPage]);
  const totalPages = Math.ceil(sortedTokens.length / itemsPerPage);

  const nextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const previousPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FFFFFF50]">
          Loading developers...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-64 flex flex-col items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FF5252]">
          Error loading developers
        </div>
        <div className="text-[16px] font-Ubuntu text-[#FFFFFF80] mt-2 max-w-md text-center">
          {error}
        </div>
        <button
          onClick={fetchTokenList}
          className="mt-4 px-4 py-2 bg-[#FFFFFF20] rounded-md hover:bg-[#FFFFFF30] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const getSortLabel = (option: SortOption): string => {
    switch (option) {
      case "models":
        return "Models";
      case "tvl":
        return "TVL";
      case "volume":
        return "Volume";
      default:
        return "Models";
    }
  };

  const handleSortChange = (option: SortOption) => {
    if (sortBy === option) {
      // Toggle sort order if same option selected
      setSortOrder(sortOrder === "desc" ? "asc" : "desc");
    } else {
      // Set new sort option with desc as default
      setSortBy(option);
      setSortOrder("desc");
    }
    setCurrentPage(0); // Reset to first page when sorting changes
  };

  return (
    <div className="w-full px-2">
      {/* Sort Dropdown */}
      <div className="mb-6 flex justify-start">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <GradientDiv
              className="flex items-center gap-2 px-5 py-2 text-white font-semibold cursor-pointer   transition-all duration-300"
              innerClass="rounded-[6px]"
              borderWidth="1px"
            >
              <span className="text-white text-[16px] font-Ubuntu">
                Sort By: {getSortLabel(sortBy)}
              </span>
              <ChevronDown className="w-4 h-4 text-white" />
            </GradientDiv>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-48 bg-[#1A1A1A] border border-[#3B3B3B] rounded-lg p-1"
          >
            <DropdownMenuItem
              onClick={() => handleSortChange("models")}
              className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-[#FFFFFF12] cursor-pointer text-white"
            >
              <span>Models</span>
              {sortBy === "models" && (
                <span className="text-xs text-gray-400">
                  {sortOrder === "desc" ? "↓" : "↑"}
                </span>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleSortChange("tvl")}
              className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-[#FFFFFF12] cursor-pointer text-white"
            >
              <span>TVL</span>
              {sortBy === "tvl" && (
                <span className="text-xs text-gray-400">
                  {sortOrder === "desc" ? "↓" : "↑"}
                </span>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleSortChange("volume")}
              className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-[#FFFFFF12] cursor-pointer text-white"
            >
              <span>Volume</span>
              {sortBy === "volume" && (
                <span className="text-xs text-gray-400">
                  {sortOrder === "desc" ? "↓" : "↑"}
                </span>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Developer Cards Grid */}
      <div className="flex flex-row flex-wrap gap-4 w-full overflow-x-auto justify-center md:justify-start">
        {paginatedTokens.length > 0 ? (
          paginatedTokens.map((token, index) => {
            const change = token.hrChg24 || "+0.00%";
            const isPositive = parseFloat(change.replace("%", "")) > 0;

            return (
              <div
                key={token.creator}
                className="bg-[#FFFFFF04]  w-[273px] border border-[#3B3B3B] rounded-[8px] p-4 pb-0 px-0 backdrop-blur-[12px] hover:border-[#FFFFFF40] transition-all duration-300"
              >
                <div className="px-4">
                  {/* Developer Avatar and Info */}
                  <div className="flex flex-col items-center justify-center mb-6">
                    <img
                      src={token.imgurl}
                      alt={token.creator}
                      className="w-20 h-20 rounded-full mb-3 bg-white items-center"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
                      }}
                    />
                    <h3 className="text-white text-[16px] font-bold font-Ubuntu text-center leading-tight">
                      {token.Token}
                    </h3>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[#FFFFFF50] text-[12px]">
                        Developer: {token.creator}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="">
                  {/* Stats */}
                  <div className="">
                    <div className="flex justify-between items-center px-4 border-b border-t pt-2 border-[#3B3B3B] pb-2">
                      <span className="text-[#fff] text-[14px]">Models</span>
                      <span className="text-white text-[14px] font-medium">
                        {token?.Models}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-4 border-b pt-2 border-[#3B3B3B] pb-2">
                      <span className="text-[#fff] text-[14px]">TVL</span>
                      <span className="text-white text-[14px] font-medium">
                        {token.TVL}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-4 border-b border-[#3B3B3B] pb-2 pt-2">
                      <span className="text-[#fff] text-[14px]">Volume</span>
                      <span className="text-white text-[14px] font-medium">
                        {token.volume24h}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div
                    className="cursor-pointer"
                    onClick={() => {
                      const match = token.website.match(
                        /huggingface\.co\/([^/]+)/
                      );
                      const developer = match?.[1];
                      if (developer) {
                        navigate.push(`/developers/${developer}`);
                      }
                    }}
                  >
                    <Button
                      variant="outline"
                      className="w-full border-[#FFFFFF20] border-0 border-r-[1px] rounded-none text-white bg-transparent hover:bg-[#FFFFFF10] hover:text-white text-[12px] font-medium h-8"
                    >
                      More Info
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 w-full">
            <div className="text-white/75 text-2xl font-medium">
              No organizations found
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end space-x-2 py-4">
        <span className="text-[#FFFFFF80] mx-2">
          Page {currentPage + 1} of {Math.max(1, totalPages)}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="rounded-[8px] backdrop-blur-[12px] bg-[#151515] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-4"
          onClick={previousPage}
          disabled={currentPage === 0}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-[8px] backdrop-blur-[12px] bg-[#151515] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-4"
          onClick={nextPage}
          disabled={currentPage >= totalPages - 1}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
