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
};

interface SearchPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchPopup: React.FC<SearchPopupProps> = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const popupRef = useRef<HTMLDivElement>(null);
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const isMobile = useMediaQuery({ maxWidth: 767 });
  const pageSize = isMobile ? 5 : 10;
  const filteredTokens = tokenList
    .filter((token) =>
      token.Token.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      // Sort by startsWith first, then includes
      const aStarts = a.Token.toLowerCase().startsWith(
        searchTerm.toLowerCase()
      );
      const bStarts = b.Token.toLowerCase().startsWith(
        searchTerm.toLowerCase()
      );

      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0; // preserve original order if both are the same
    });
  const totalPages = Math.ceil(filteredTokens.length / pageSize);
  const paginatedTokens = filteredTokens.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  // Fetch token list from API
  const fetchTokenList = async () => {
    try {
      setLoading(true);
      const apiUrl = `${ENVS.API_URL}/tokens`;
      console.log("Fetching tokens from:", apiUrl);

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
        throw new Error(
          `Failed to fetch tokens: ${response.status} ${errorText}`
        );
      }

      const data = await response.json();
      console.log("API response:", data);

      // Check if the response has a 'value' property containing the token array
      const tokens = data.value || data;

      if (!Array.isArray(tokens)) {
        console.error("Tokens is not an array:", tokens);
        throw new Error("Tokens data is not in expected format");
      }

      console.log("Tokens processed:", tokens.length);
      setTokenList(tokens);
    } catch (error) {
      console.error("Error fetching tokens:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch token list on component mount and every 5 minutes
  useEffect(() => {
    fetchTokenList();
    // Refresh data every 5 minutes
    const interval = setInterval(fetchTokenList, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (!isOpen) return null;

  const ProjectCard = ({
    Token,
    MarketCap,
    hrChg24,
    imgurl,
    priceInPaca,
  }: Item) => (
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
            className={`${parseFloat(hrChg24) > 0 ? "text-[#6FCFB2]" : parseFloat(hrChg24) < 0 ? "text-[#FF6B6B]" : "text-[#ffffff95]"} font-bold font-Ubuntu`}
          >
            {parseFloat(hrChg24) > 0 ? "+" : parseFloat(hrChg24) < 0 ? "-" : ""}
            {hrChg24}
          </div>
        </div>
      </div>
    </div>
  );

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
      {/* Token List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3 min-h-[20vh] max-h-[100vh] p-2 md:p-6 justify-center overflow-y-auto">
        {paginatedTokens.map((token, i) => (
          <div
            key={i}
            className="cursor-pointer"
            onClick={() => {
              const website = token.website;
              const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
              if (match) {
                const creator = match[1];
                // Use the model name from the URL if available
                const urlModel = match[2];
                if (urlModel) {
                  router.push(`/${creator}/${urlModel}`);
                }
              }
            }}
          >
            <ProjectCard key={i} {...token} />
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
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
