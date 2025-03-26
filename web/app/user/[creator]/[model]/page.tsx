"use client";
import { useEffect, useRef, useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table-organisation";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import { createConfig, http, useReadContract } from "wagmi";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { ModelData } from "@/app/types/ModelDataType";
import { Clipboard, ClipboardCheck } from "lucide-react";
import { createPublicClient, http as viemHttp } from "viem";
import { base } from "wagmi/chains";
import { Abi } from "viem";
import axios from "axios";
import { IModel } from "@/lib/interface";

export const config = createConfig({
  chains: [base] as const,
  transports: {
    [base.id]: http(ENVS.BASE_RPC_URL),
  },
});

type TokenDetail = {
  Price: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
};

export default function Home({
  params,
}: {
  params: { creator: string; model: string };
}) {
  // State
  const [tokenAddress, setTokenAddress] = useState<string | null>(null);
  const [ticker, setTicker] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();

  const [holders, setHolders] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [prevCursors, setPrevCursors] = useState<(string | null)[]>([]);
  const [page, setPage] = useState(1);
  const [holderLoading, setHolderLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");
  const [modelData, setModelData] = useState<IModel>();
  const [tokenInfo, setTokenInfo] = useState<{ data: any } | null>(null);

  const socialLinks = [
    { text: "0x1C4C...F463a3", icon: null },
    { text: "deepseek.ai", icon: "./web.svg" },
    { text: "@deepseek", icon: "./x-icon-white.svg" },
    { text: "DeepSeek", icon: "./huggingface.svg" },
  ];

  const SocialLinkItem = ({
    text,
    icon,
  }: {
    text: string;
    icon: string | null;
  }) => (
    <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
      {icon && <img src={icon} alt="icon" className="w-5 h-5" />}
      <span className="text-[#FFFFFF] font-regular">{text}</span>
    </div>
  );
  const hasFetchedRef = useRef(false);

  // Get token address from model name
  useEffect(() => {
    const getTokenAddress = async () => {
      try {
        // For other models, continue with the existing logic
        console.log("Finding token for model:", params.creator, params.model);
        const modelUrl = `https://huggingface.co/${params.creator}/${params.model}`;
        console.log("Looking for website:", modelUrl);

        let id = 0;
        while (true) {
          try {
            // Create a viem public client for contract reads
            const publicClient = createPublicClient({
              chain: base,
              transport: viemHttp(ENVS.BASE_RPC_URL),
            });

            // Get token address for this index
            const tokenAddress = (await publicClient.readContract({
              address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
              abi: Bonding.abi as Abi,
              functionName: "tokenInfos",
              args: [BigInt(id)],
            })) as `0x${string}`;

            // Get token info for this address
            const tokenInfo = (await publicClient.readContract({
              address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
              abi: Bonding.abi as Abi,
              functionName: "tokenInfo",
              args: [tokenAddress],
            })) as any[];

            // Check if this token's website matches our model URL
            const website = tokenInfo[10]; // website field from Token struct
            console.log(`Token ${tokenAddress} website:`, website);

            if (website.toLowerCase() === modelUrl.toLowerCase()) {
              console.log("Found matching token:", tokenAddress);
              setTokenAddress(tokenAddress);
              setTicker(tokenInfo[4].ticker);
              setTokenInfo({ data: tokenInfo });
              break;
            }

            id++;
          } catch (err) {
            // If we get an error, we've likely reached the end of the token list
            console.log("Reached end of token list or encountered error:", err);
            break;
          }
        }
      } catch (err) {
        console.error("Error getting token address:", err);
      }
    };

    getTokenAddress();
  }, [params.creator, params.model]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Construct the model ID
        const modelId = `${params.creator}/${params.model}`;
        console.log("Fetching model data for:", modelId);

        // Fetch model data
        const response = await fetch(
          `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch model data: ${response.status}`);
        }

        const data = await response.json();
        if (!data.model) {
          throw new Error("Model not found");
        }

        setModelData(data.model);

        // Only fetch token data if we have the token address
        if (tokenAddress) {
          try {
            fetchHolders();

            console.log("Fetching token data for address:", tokenAddress);
            const tokenResponse = await fetch(
              `/api/basescan?tokenAddress=${encodeURIComponent(tokenAddress)}`
            );
            if (tokenResponse.ok) {
              const tokenData = await tokenResponse.json();
              console.log("Received token data:", tokenData);
              if (tokenData.success && tokenData.data) {
                setTokenDetail({
                  Price: tokenData.data.price,
                  MarketCap: tokenData.data.marketCap,
                  hrChg24: tokenData.data.priceChange24h,
                  TVL: tokenData.data.tvl,
                  Volume: tokenData.data.volume24h,
                });
                setHolderCount(tokenData.data.holderCount);
              }
            }
            setIsLoading(false);
          } catch (tokenError) {
            console.error("Error fetching token data:", tokenError);
          }
        } else {
          console.log("No token address available yet");
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        setError(
          error instanceof Error ? error.message : "Failed to fetch data"
        );
        setIsLoading(false);
      }
    };

    fetchData();
  }, [params.creator, params.model, tokenAddress]);

  // Fetch Token Holders
  const fetchHolders = async (newCursor: string | null = null) => {
    setHolderLoading(true);
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/holders/${tokenAddress}`,
        {
          params: {
            limit: 20,
            cursor: newCursor || undefined,
          },
        }
      );

      setHolders(response.data.holders);
      setCursor(response.data.nextCursor || null);
      setPage(response.data.page);
      setPrevCursors((prev) => [...prev, newCursor]);
    } catch (error) {
      setError("Failed to fetch token holders. Please try again.");
    } finally {
      setHolderLoading(false);
    }
  };

  function shortenAddress(address: string, length: number = 6): string {
    return `${address.slice(0, length)}...${address.slice(-length)}`;
  }

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (tokenAddress) {
      navigator.clipboard.writeText(tokenAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000); // Reset after 2 seconds
    }
  };
  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }
  // Main Layout
  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      {/* 3D Background */}
      <div
        className="absolute inset-0 z-0 hidden lg:block"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content Container */}
      <div
        style={{ zoom: 0.8 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-40 lg:mt-32 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full">
            {/* Header Section */}
            <div className="flex flex-col md:flex-col lg:flex-row items-start md:items-center justify-between gap-6">
              {/* Logo */}
              <div className="flex flex-col md:flex-row items-center lg:items-start md:items-center justify-center lg:justify-normal gap-4 w-full md:w-full">
                <img
                  src={
                    modelData?.authorData?.avatarUrl || "/default-avatar.png"
                  }
                  className="w-[128px] h-[128px] md:w-32 md:h-32 rounded-full"
                  alt={modelData?.id || "Model"}
                />
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[24px] md:text-[32px]">
                    {tokenInfo?.data && tokenInfo.data[4]["name"]}
                  </div>
                  <span className="text-[#FFFFFF50] text-[24px] md:text-[32px] font-bold">
                    ${ticker || "No data available"}
                  </span>
                  <div className="flex flex-wrap gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                    <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                      Company
                    </div>
                    <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                      Edit Profile
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Social Links */}
              <div className="flex lg:hidden justify-center flex-wrap gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                {tokenAddress && (
                  <>
                    <div className="flex items-center gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                      <span className="truncate max-w-[120px]">
                        {shortenAddress(tokenAddress)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          navigator.clipboard.writeText(tokenAddress);
                        }}
                        className="p-1 rounded-md hover:bg-white/10"
                        title="Copy address"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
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
                    <a
                      href={`https://basescan.org/address/${tokenAddress}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2"
                    >
                      <span>Basescan</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                      </svg>
                    </a>
                  </>
                )}
              </div>

              {/* Market Cap */}
              <div className="flex flex-col w-full md:w-auto">
                <span className="text-[#FFFFFF50] text-[18px] md:text-[21px] text-start md:text-center lg:text-end">
                  Hugging Face Metrics
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 p-2 backdrop-blur-[12px] w-full">
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {modelData?.downloads ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Last Modified
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {(modelData?.lastModified &&
                        new Date(modelData.lastModified).toLocaleDateString(
                          "en-US"
                        )) ??
                        "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Likes
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {modelData?.likes ?? "No data available"}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 p-2 backdrop-blur-[12px] w-full mt-2">
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Author
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {modelData?.author ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Id
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {modelData?.id ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2 h-full">
                    <div className="flex flex-row items-end justify-start gap-2 font-bold text-Ubuntu">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Pipeline Tag
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px] truncate">
                      {modelData?.pipeline_tag ?? "N/A"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Social Links */}
            <div className="hidden lg:flex flex-wrap gap-2 font-Ubuntu text-[14px] md:text-[16px]">
              {tokenAddress && (
                <>
                  <div className="flex items-center gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                    <span className="truncate max-w-[120px]">
                      {shortenAddress(tokenAddress)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        navigator.clipboard.writeText(tokenAddress);
                      }}
                      className="p-1 rounded-md hover:bg-white/10"
                      title="Copy address"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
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
                  <a
                    href={`https://basescan.org/address/${tokenAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center cursor-pointer gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2 hover:bg-white/10"
                  >
                    <span>Basescan</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                  </a>
                </>
              )}
            </div>

            <div className="flex flex-col w-full ">
              <div className="mt-4 md:mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                <div>
                  <span className="text-[#FFFFFF50] font-regular text-[18px] md:text-[21px]">
                    {tokenInfo?.data && tokenInfo.data[4]["name"]} Biography
                  </span>
                  <p className="text-[#FFFFFF] font-regular text-[16px] md:text-[21px]">
                    {tokenInfo?.data && tokenInfo.data[5]}
                  </p>
                </div>

                {activeSection === "holders" && (
                  <div className="text-white">
                    <div className="flex flex-col gap-2">
                      {[...Array(10)].map((_, index) => (
                        <div
                          key={index}
                          className="flex justify-between text-[14px] md:text-[16px]"
                        >
                          <span>{index + 1}. 0xfad4...788e2e</span>
                          <span className="text-[#FFFFFF50]">
                            2,017,400 (4.03%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeSection === "models" && <DataTable />}
              </div>
            </div>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4">
              <span className="text-[#FFFFFF50] font-regular text-[18px] md:text-[21px]">
                Models (63)
              </span>
              <SecondaryButton name="Add More Models" />
            </div>
            <div className="overflow-x-auto">
              <DataTable filterAuthor={modelData?.author} />
            </div>
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup />
        <Footer />
      </div>
    </main>
  );
}
