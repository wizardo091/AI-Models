"use client";
import { useEffect, useRef, useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";

import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import { createConfig, http, useAccount, useReadContract } from "wagmi";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { ModelData } from "@/app/types/ModelDataType";
import { Clipboard, ClipboardCheck } from "lucide-react";
import { createPublicClient, http as viemHttp } from "viem";
import { base } from "wagmi/chains";
import { Abi } from "viem";
import axios from "axios";
import { IModel } from "@/lib/interface";
import { DataTablePortfolio } from "@/components/data-table-portfolio";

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
  const { address } = useAccount();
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
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-30 lg:mt-16 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 rounded-[8px] w-full">
            {/* Header Section */}

            <div className="overflow-x-auto">
              <DataTablePortfolio address={address as string} />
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
