"use client";

import { Button } from "@/components/ui/button";
import { ENVS } from "@/configuration";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ProjectCard from "./project-card";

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

  const fetchTokenList = async () => {
    try {
      setLoading(true);
      setError(null);
      const apiUrl = `${ENVS.API_URL}/tokens`;
      console.log("Fetching tokens from:", apiUrl);

      try {
        const response = await fetch(apiUrl, {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          cache: "no-cache",
          credentials: "omit", // Don't send cookies with the request
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error("API response not OK:", response.status, errorText);
          setError(
            `Failed to fetch tokens: ${response.status} ${errorText.substring(0, 100)}`
          );
          return;
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          console.error(
            "Response is not JSON:",
            contentType,
            text.substring(0, 200)
          );
          setError(`Received non-JSON response: ${contentType}`);
          return;
        }

        const data = await response.json();
        console.log("API response:", data);

        // Check if the response has a 'value' property containing the token array
        const tokens = data.value || data;

        if (!Array.isArray(tokens)) {
          console.error("Tokens is not an array:", tokens);
          setError("Tokens data is not in expected format");
          return;
        }
        console.log("Tokens processed:", tokens);

        // Process tokens to extract creators from website URLs
        // First extract creators from all tokens
        const processedTokens = tokens.map((token: Item) => {
          const website = token.website || "";
          const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);

          if (match) {
            // Extract creator from the URL
            const creator = match[1];
            return {
              ...token,
              creator: creator,
            };
          }

          // If no match, use the first part of the token name as fallback
          const fullName = token.Token || "";
          const model = fullName.replace("model ", "");
          const creator = model.split("-")[0];

          return {
            ...token,
            creator: creator,
          };
        });

        // Get unique creators
        const uniqueCreators = Array.from(
          new Set(processedTokens.map((token: any) => token.creator))
        ).map((creator) => {
          // Find all tokens for this creator
          const creatorTokens = processedTokens.filter(
            (token: any) => token.creator === creator
          );

          // Find the first token for this creator to use as representative for non-numeric fields
          const representativeToken = creatorTokens[0];

          // Sum up all TVLs, MarketCaps, and Holders for this creator
          const totalTVL = creatorTokens.reduce((sum, token) => {
            const tvl = parseFloat(token.TVL?.replace(/[^0-9.-]/g, "") || "0");
            return sum + (isNaN(tvl) ? 0 : tvl);
          }, 0);

          const totalMarketCap = creatorTokens.reduce((sum, token) => {
            const marketCap = parseFloat(
              token.MarketCap?.replace(/[^0-9.-]/g, "") || "0"
            );
            return sum + (isNaN(marketCap) ? 0 : marketCap);
          }, 0);

          const totalHolders = creatorTokens.reduce((sum, token) => {
            const holders = parseInt(
              token.Holders?.replace(/[^0-9]/g, "") || "0"
            );
            return sum + (isNaN(holders) ? 0 : holders);
          }, 0);

          return {
            creator: creator,
            // Include any other relevant information from the representative token
            Token: creator,
            MarketCap: totalMarketCap.toLocaleString(),
            hrChg24: representativeToken?.hrChg24 || "0%",
            imgurl: representativeToken?.imgurl || "",
            TVL: totalTVL.toLocaleString(),
            Holders: totalHolders.toLocaleString(),
            contractAddress: representativeToken?.contractAddress || "",
            website: representativeToken?.website || "",
          };
        });

        // Apply initial filtering if filterAuthor is provided
        const filteredTokens = filterAuthor
          ? processedTokens.filter((token: Item) => {
              const match = token.website?.match(
                /huggingface\.co\/([^/]+)\/([^/]+)/
              );
              if (match) {
                const creator = match[1];
                return creator === filterAuthor;
              }
              return false;
            })
          : processedTokens;

        // Apply singularity filter if enabled
        const finalFilteredTokens = filteredTokens;

        console.log("Filtered tokens:", finalFilteredTokens.length);
        console.log("processedTokens tokens:", processedTokens);
        console.log("uniqueCreators tokens:", uniqueCreators);

        setTokenList(uniqueCreators);
      } catch (fetchError) {
        console.error("Fetch error:", fetchError);

        // Check if it might be a mixed content error
        if (
          window.location.protocol === "https:" &&
          apiUrl.startsWith("http:") &&
          !(fetchError instanceof TypeError)
        ) {
          setError(
            `Mixed content error: Secure page trying to load insecure API (${apiUrl}). Please update API_URL to use HTTPS.`
          );
        } else {
          setError(
            `Error fetching tokens: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`
          );
        }
      }
    } catch (error) {
      console.error("General error:", error);
      setError(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenList();
    // Refresh data every 5 minutes
    const interval = setInterval(fetchTokenList, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Pagination logic
  const paginatedTokens = useMemo(() => {
    const startIndex = currentPage * itemsPerPage;
    return tokenList.slice(startIndex, startIndex + itemsPerPage);
  }, [tokenList, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(tokenList.length / itemsPerPage);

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

  return (
    <div className="w-full">
      <div className="rounded-md">
        {/* Desktop View */}
        <div className="px-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {paginatedTokens.length > 0 ? (
              paginatedTokens.map((token, index) => (
                <div
                  className="cursor-pointer"
                  onClick={() => {
                    const modelId = token.website.split("huggingface.co/")[1];
                    console.log(modelId);
                    if (modelId) {
                      navigate.push(`/developers/${modelId}`);
                    }
                  }}
                >
                  <ProjectCard
                    key={index}
                    img={token.imgurl}
                    title={token.Token}
                    type={token?.creator || ""}
                    TVL={token.TVL}
                  />
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-8 text-[#FFFFFF50]">
                No organizations found
              </div>
            )}
          </div>

          <div className="flex items-center justify-end space-x-2 py-4">
            <div className="flex items-center space-x-2">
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
        </div>
      </div>
    </div>
  );
}
