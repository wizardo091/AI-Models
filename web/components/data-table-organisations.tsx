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

  function extractCreator(token: Item): string {
    const website = token.website || "";
    const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
    if (match) return match[1];
    const name = token.Token || "";
    return name.replace("model ", "").split("-")[0];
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
        seen.set(token.creator, {
          creator: token.creator,
          Token: token.creator,
          MarketCap: token.MarketCap || "0",
          hrChg24: token.hrChg24 || "0%",
          imgurl: token.imgurl || "",
          TVL: token.TVL || "0",
          Holders: token.Holders || "0",
          contractAddress: token.contractAddress || "",
          website: token.website || "",
        });
      } else {
        // Creator already exists - sum the TVL values
        const existing = seen.get(token.creator)!;
        const existingTVL = parseFloat(existing.TVL.replace(/[,$]/g, "")) || 0;
        const currentTVL =
          parseFloat((token.TVL || "0").replace(/[,$]/g, "")) || 0;
        const totalTVL = existingTVL + currentTVL;

        // Update the existing entry with summed TVL
        seen.set(token.creator, {
          ...existing,
          TVL: totalTVL.toString(),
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
    <div className="w-full px-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {paginatedTokens.length > 0 ? (
          paginatedTokens.map((token, index) => (
            <div
              className="cursor-pointer"
              onClick={() => {
                const match = token.website.match(/huggingface\.co\/([^/]+)/);
                const developer = match?.[1];
                if (developer) {
                  navigate.push(`/developers/${developer}`);
                }
              }}
              key={token.creator}
            >
              <ProjectCard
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
