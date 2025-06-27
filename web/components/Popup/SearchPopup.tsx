"use client";

import { ENVS } from "@/configuration";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { GradientButton } from "../ui/button";
import { Input } from "../ui/input";

type Item = {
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
  const [tokenList2, setTokenList2] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [visibleItems, setVisibleItems] = useState(10);
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<string>("Oldest");
  const filteredTokens = tokenList.filter((token) =>
    token.Token.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const loadMore = () => {
    setVisibleItems((prevVisibleItems) => prevVisibleItems + 10);
  };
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
      setTokenList2(tokens);
    } catch (error) {
      console.error("Error fetching tokens:", error);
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
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ProjectCard = ({ Token, MarketCap, hrChg24, imgurl }: Item) => (
    <div className=" cursor-pointer flex justify-between h-[94px] w-full items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <img
          src={imgurl}
          alt={Token}
          className="w-[48px] h-[48px] rounded-full flex-shrink-0"
        />
        <div className="flex flex-col min-w-0 overflow-hidden">
          <p className="text-[18px] font-bold font-Ubuntu truncate">{Token}</p>
          <div className="text-[18px] text-[#fff] font-bold font-Ubuntu truncate">
            {MarketCap}
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <p className="text-[18px] font-bold font-Ubuntu truncate max-w-[120px]">
          24hr
        </p>
        <div
          className={`text-[18px] ${parseFloat(hrChg24) >= 0 ? "text-[#6FCFB2]" : "text-[#FF6B6B]"} font-bold font-Ubuntu`}
        >
          {hrChg24}
        </div>
      </div>
      <div className="flex items-center">
        {/* <Link
          href={`/${token.split("-")[0]}/${token}`}
          className="bg-[#FFFFFF20] hover:bg-[#FFFFFF30] px-3 py-1 rounded-full text-sm font-Ubuntu"
        >
          View
        </Link> */}
      </div>
    </div>
  );

  const BoostedProject = ({ project = "Deepseek", change = "+30%" }) => (
    <div className="flex items-center gap-2 max-w-full">
      <img
        src="./Deepseek.png"
        alt={project}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
      />
      <div className="flex flex-col">
        <p className="text-sm sm:text-base font-bold font-Ubuntu truncate">
          {project}
        </p>
        <div className="text-sm sm:text-base text-[#6FCFB2] font-bold font-Ubuntu">
          {change}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 p-3 z-50 ">
      <div
        ref={popupRef}
        className="bg-[#FFFFFF20] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative md:mx-4 mx-4"
      >
        <div className="flex items-center gap-2 border-opacity-20 px-2 border-b border-[#FFF]">
          <img src="/search.svg" alt="search" className="w-5 h-5" />
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="flex-1 bg-transparent placeholder:text-[#FFFFFF] border-none text-white"
            autoFocus
          />
          <button
            onClick={onClose}
            className="text-white hover:text-gray-300"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col">
          <div className="p-3 flex justify-between items-center flex-row bg-[#151515] overflow-y-auto md:px-6">
            <div className="flex flex-row gap-2">
              {activeFilter === "Oldest" ? (
                <GradientButton
                  name="Oldest"
                  onClick={() => {
                    setActiveFilter("Oldest");
                    setTokenList([...tokenList2]); // Keep original order
                  }}
                  variant="primary"
                />
              ) : (
                <GradientButton
                  variant="secondary"
                  name="Oldest"
                  onClick={() => {
                    setActiveFilter("Oldest");
                    setTokenList([...tokenList2]); // Keep original order
                  }}
                />
              )}
              {activeFilter === "Newest" ? (
                <GradientButton
                  name="Newest"
                  onClick={() => {
                    setActiveFilter("Newest");
                    // setTokenList([...tokenList].reverse()); // Reverse the list
                  }}
                  variant="primary"
                />
              ) : (
                <GradientButton
                  variant="secondary"
                  name="Newest"
                  onClick={() => {
                    setActiveFilter("Newest");
                    setTokenList([...tokenList].reverse()); // Reverse the list
                  }}
                />
              )}
            </div>
            <div className="flex flex-row gap-2">
              GET BOOSTED
              <img src="/power.svg" alt="power" className="w-5 h-5" />
            </div>
          </div>

          {/* <div className="bg-custom-gradient p-[1.5px] px-0">
            <div className="backdrop-blur-[42%] bg-cover pt-[1px] p-[1px] bg-[#151515]">
              <div className="flex flex-row gap-2">
                <div className="px-[30px] py-[15px] flex flex-row gap-2">
                  <img src="/power.svg" alt="power" className="w-5 h-5" />
                  BOOSTED
                </div>
                <div className="bg-custom-gradient p-[1px] px-0">
                  <div className="backdrop-blur-[42%] bg-cover pt-[1px] p-[1px] bg-[#151515]" />
                </div>
                <div className="flex flex-row gap-4 w-full items-center justify-evenly">
                  {[...Array(6)].map((_, i) => (
                    <BoostedProject key={i} />
                  ))}
                </div>
              </div>
            </div>
          </div> */}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3 min-h-[20vh] max-h-[100vh] p-2 md:p-6 justify-center overflow-y-auto">
            {filteredTokens.slice(0, visibleItems).map((token, i) => (
              <div
                key={i}
                className="cursor-pointer"
                onClick={() => {
                  const website = token.website;
                  const match = website.match(
                    /huggingface\.co\/([^/]+)\/([^/]+)/
                  );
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
          {visibleItems < filteredTokens.length && (
            <div className="flex items-center justify-center m-10">
              <GradientButton name="Load More" onClick={loadMore} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchPopup;
