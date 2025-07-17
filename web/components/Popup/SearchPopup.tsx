"use client";

import { ENVS } from "@/configuration";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { GradientButton } from "../ui/button";
import { Input } from "../ui/input";
import { Price } from "../Price";
import Popup from "./Popup";
import { useMediaQuery } from "react-responsive";

type Item = {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
  priceInPaca: string;
  creator?: string;
};

type Developer = {
  creator: string;
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
};

interface SearchPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchPopup: React.FC<SearchPopupProps> = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const popupRef = useRef<HTMLDivElement>(null);
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [developerList, setDeveloperList] = useState<Developer[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const isMobile = useMediaQuery({ maxWidth: 767 });
  const pageSize = isMobile ? 5 : 10;

  // Extract creator from token website
  const extractCreator = (token: Item): string => {
    const website = token.website || "";
    const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
    if (match) return match[1];
    const name = token.Token || "";
    return name.replace("model ", "").split("-")[0];
  };

  // Process tokens to add creator information
  const processTokens = (tokens: Item[]): Item[] => {
    return tokens.map((token) => ({
      ...token,
      creator: extractCreator(token),
    }));
  };

  // Extract unique developers from tokens
  const extractUniqueDevelopers = (tokens: Item[]): Developer[] => {
    const seen = new Map<string, Developer>();
    for (const token of tokens) {
      if (!token.creator) continue;

      if (!seen.has(token.creator)) {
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
        const existing = seen.get(token.creator)!;
        const existingTVL = parseFloat(existing.TVL.replace(/[,$]/g, "")) || 0;
        const currentTVL = parseFloat((token.TVL || "0").replace(/[,$]/g, "")) || 0;
        const totalTVL = existingTVL + currentTVL;

        seen.set(token.creator, {
          ...existing,
          TVL: totalTVL.toString(),
        });
      }
    }
    return Array.from(seen.values());
  };

  // Filter and sort developers
  const filteredDevelopers = developerList
    .filter((developer) =>
      developer.creator.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const aStarts = a.creator.toLowerCase().startsWith(searchTerm.toLowerCase());
      const bStarts = b.creator.toLowerCase().startsWith(searchTerm.toLowerCase());

      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });

  // Filter and sort tokens
  const filteredTokens = tokenList
    .filter((token) =>
      token.Token.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const aStarts = a.Token.toLowerCase().startsWith(searchTerm.toLowerCase());
      const bStarts = b.Token.toLowerCase().startsWith(searchTerm.toLowerCase());

      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });

  const totalPages = Math.ceil((filteredDevelopers.length + filteredTokens.length) / pageSize);
  const allResults = [...filteredDevelopers, ...filteredTokens];
  const paginatedResults = allResults.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Fetch token list from API
  const fetchTokenList = async () => {
    try {
      setLoading(true);
      const apiUrl = `${ENVS.API_URL}/tokens`;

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
        console.error("API response not OK:", response.status, errorText);
        throw new Error(
          `Failed to fetch tokens: ${response.status} ${errorText}`
        );
      }

      const data = await response.json();
      const tokens = data.value || data;

      if (!Array.isArray(tokens)) {
        console.error("Tokens is not an array:", tokens);
        throw new Error("Tokens data is not in expected format");
      }

      const processedTokens = processTokens(tokens);
      setTokenList(processedTokens);
      
      // Extract developers from tokens
      const developers = extractUniqueDevelopers(processedTokens);
      setDeveloperList(developers);
    } catch (error) {
      console.error("Error fetching tokens:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch token list on component mount and every 5 minutes
  useEffect(() => {
    fetchTokenList();
    const interval = setInterval(fetchTokenList, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const ProjectCard = ({
    Token,
    MarketCap,
    hrChg24,
    imgurl,
    priceInPaca,
  }: Item) => {
    // Clean hrChg24 value to avoid double +/- signs
    const cleanHrChg24 = hrChg24.replace(/^[+-]/, '');
    const isPositive = parseFloat(hrChg24) > 0;
    const isNegative = parseFloat(hrChg24) < 0;
    
    return (
      <div
        className={`flex justify-between items-center w-full p-4 text-lg
      backdrop-blur-[12px] bg-[#151515] rounded-lg border-opacity-20 border border-white`}
      >
        <div className="flex items-center gap-2 w-1/2">
          <img
            src={imgurl}
            alt={Token}
            className="w-12 h-12 rounded-full flex-shrink-0"
          />
          <div className="flex flex-col w-full">
            <p className="font-bold truncate" title={Token}>
              {Token}
            </p>
            <p className="">{MarketCap}</p>
          </div>
        </div>
        <div className="flex gap-6 mr-2">
          <div className="flex flex-col text-right">
            <p className="">Price</p>
            <p className="">
              <Price value={Number(priceInPaca)} />
            </p>
          </div>
          <div className="flex flex-col text-right">
            <p className="">24hr</p>
            <div
              className={`${isPositive ? "text-[#6FCFB2]" : isNegative ? "text-[#FF6B6B]" : "text-[#ffffff95]"} font-bold font-Ubuntu`}
            >
              {isPositive ? "+" : isNegative ? "-" : ""}
              {cleanHrChg24}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const DeveloperCard = ({
    creator,
    imgurl,
    TVL,
  }: Developer) => {
    // Clean TVL value to avoid double $ signs
    const cleanTVL = TVL.replace(/^\$/, '');
    
    return (
      <div
        className={`flex justify-between items-center w-full p-4 text-lg
      backdrop-blur-[12px] bg-[#151515] rounded-lg border-opacity-20 border border-white`}
      >
        <div className="flex items-center gap-2 w-1/2">
          <img
            src={imgurl}
            alt={creator}
            className="w-12 h-12 rounded-full flex-shrink-0"
          />
          <div className="flex flex-col w-full">
            <p className="font-bold truncate" title={creator}>
              {creator}
            </p>
            <p className="text-[#ffffff75]">Developer</p>
          </div>
        </div>
        <div className="flex gap-6 mr-2">
          <div className="flex flex-col text-right">
            <p className="">TVL</p>
            <p className="">${cleanTVL}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-[20vh]">
          <div className="text-[#FFFFFF50] text-lg">Loading...</div>
        </div>
      );
    }

    if (searchTerm && filteredDevelopers.length === 0 && filteredTokens.length === 0) {
      return (
        <div className="flex items-center justify-center min-h-[20vh]">
          <div className="text-[#FFFFFF50] text-lg">No results found</div>
        </div>
      );
    }

    // Show top developers and models when no search term
    if (!searchTerm) {
      const topDevelopers = developerList
        .sort((a, b) => parseFloat(b.TVL.replace(/[,$]/g, "")) - parseFloat(a.TVL.replace(/[,$]/g, "")))
        .slice(0, isMobile ? 3 : 6);
      
      const topTokens = tokenList
        .sort((a, b) => parseFloat(b.MarketCap.replace(/[,$]/g, "")) - parseFloat(a.MarketCap.replace(/[,$]/g, "")))
        .slice(0, isMobile ? 3 : 6);

      return (
        <div className="space-y-6">
          {/* Top Developers Section */}
          {topDevelopers.length > 0 && (
            <div>
              <h3 className="text-white font-bold text-lg mb-3 px-2">Top Developers</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
                {topDevelopers.map((developer, i) => (
                  <div
                    key={`top-dev-${i}`}
                    className="cursor-pointer"
                    onClick={() => {
                      router.push(`/developers/${developer.creator}`);
                      onClose();
                    }}
                  >
                    <DeveloperCard {...developer} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Models Section */}
          {topTokens.length > 0 && (
            <div>
              <h3 className="text-white font-bold text-lg mb-3 px-2">Top Models</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
                {topTokens.map((token, i) => (
                  <div
                    key={`top-token-${i}`}
                    className="cursor-pointer"
                    onClick={() => {
                      const website = token.website;
                      const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
                      if (match) {
                        const creator = match[1];
                        const urlModel = match[2];
                        if (urlModel) {
                          router.push(`/${creator}/${urlModel}`);
                          onClose();
                        }
                      }
                    }}
                  >
                    <ProjectCard {...token} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Developers Section */}
        {filteredDevelopers.length > 0 && (
          <div>
            <h3 className="text-white font-bold text-lg mb-3 px-2">Developers</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
              {filteredDevelopers.slice(0, isMobile ? 3 : 6).map((developer, i) => (
                <div
                  key={`dev-${i}`}
                  className="cursor-pointer"
                  onClick={() => {
                    router.push(`/developers/${developer.creator}`);
                    onClose();
                  }}
                >
                  <DeveloperCard {...developer} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Models Section */}
        {filteredTokens.length > 0 && (
          <div>
            <h3 className="text-white font-bold text-lg mb-3 px-2">Models</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
              {filteredTokens.slice(0, isMobile ? 3 : 6).map((token, i) => (
                <div
                  key={`token-${i}`}
                  className="cursor-pointer"
                  onClick={() => {
                    const website = token.website;
                    const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
                    if (match) {
                      const creator = match[1];
                      const urlModel = match[2];
                      if (urlModel) {
                        router.push(`/${creator}/${urlModel}`);
                        onClose();
                      }
                    }
                  }}
                >
                  <ProjectCard {...token} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title={
        <>
          <img src="/search.svg" className="w-[18px] h-[18px] ml-3 mr-2" />
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="text-xl font-normal -my-2"
            autoFocus
          />
        </>
      }
    >
      {/* Search Results */}
      <div className="min-h-[20vh] max-h-[100vh] p-2 md:p-6 justify-center overflow-y-auto">
        {renderResults()}
      </div>

      {/* Pagination - Only show for search results, not for top items */}
      {searchTerm && totalPages > 1 && (
        <div className="flex items-center justify-center mb-6 py-2 gap-4">
          <GradientButton
            name="Previous"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            isActive={currentPage > 1}
            disabled={currentPage === 1}
          />
          <span className="text-white">
            Page {currentPage} of {totalPages}
          </span>
          <GradientButton
            name="Next"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            isActive={currentPage < totalPages}
            disabled={currentPage === totalPages}
          />
        </div>
      )}
    </Popup>
  );
};

export default SearchPopup;
