"use client";
import { useEffect, useRef, useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import { useReadContract } from "wagmi";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { ModelData } from "@/app/types/ModelDataType";
import { Clipboard, ClipboardCheck } from "lucide-react";

export default function Home({ params }: { params: { id: string } }) {
  // State
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");
  const [modelData, setModelData] = useState<ModelData>();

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
  const tokenAddress: any = useReadContract({
    abi: Bonding.abi,
    address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
    functionName: "tokenInfos",
    args: [params.id],
  });

  const tokenInfo: any = useReadContract({
    abi: Bonding.abi,
    address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
    functionName: "tokenInfo",
    args: [tokenAddress.data],
  });

  console.log(tokenInfo.data);

  const fetchModelData = async (huggingFaceLink: string) => {
    const match = huggingFaceLink.match(/huggingface\.co\/(.+)/);
    if (!match || match.length < 2) return;

    const modelId = match[1];

    try {
      const response = await fetch(
        `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
      );
      if (!response.ok) {
        console.error("Failed to fetch model data");
        return;
      }

      const data = await response.json();
      if (data.models.length > 0) {
        setModelData(data.models[0]);
        console.log(data.models);
      }
    } catch (error) {
      console.error("Error fetching model data:", error);
    }
  };

  useEffect(() => {
    if (
      !tokenInfo.data ||
      !Array.isArray(tokenInfo.data) ||
      hasFetchedRef.current
    )
      return;

    fetchModelData(tokenInfo.data[10]);
    hasFetchedRef.current = true; // Prevents multiple calls
  }, [tokenInfo]);
  function shortenAddress(address: string, length: number = 6): string {
    return `${address.slice(0, length)}...${address.slice(-length)}`;
  }
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(tokenAddress.data);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000); // Reset after 2 seconds
  };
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
      <div className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full">
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-10 lg:mt-20 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full">
            {/* Header Section */}
            <div className="flex flex-col md:flex-col lg:flex-row items-start md:items-center justify-between gap-6">
              {/* Logo */}
              <div className="flex flex-col md:flex-row items-center lg:items-start md:items-center justify-center lg:justify-normal gap-4 w-full md:w-full">
                <img
                  src={tokenInfo.data && tokenInfo.data[6]}
                  className="w-16 h-16 md:w-32 md:h-32 rounded-full"
                />
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[24px] md:text-[32px]">
                    {tokenInfo.data && tokenInfo.data[4]["name"]}
                  </div>
                  <span className="text-[#FFFFFF50] text-[24px] md:text-[32px] font-bold">
                    ${tokenInfo.data && tokenInfo.data[4]["ticker"]}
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
                {tokenAddress.data && (
                  <SocialLinkItem
                    text={shortenAddress(tokenAddress.data)}
                    icon={null}
                  />
                )}
              </div>

              {/* Market Cap */}
              <div className="flex flex-col w-full md:w-auto ">
                <span className="text-[#FFFFFF50] text-[18px] md:text-[21px] text-start  md:text-center lg:text-end">
                  Hugging Face Metrics
                </span>
                <div className="flex flex-row gap-2 md:gap-3 p-2 backdrop-blur-[12px] w-full">
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-auto lg:w-[130px] items-end justify-start gap-2 font-bold text-Ubuntu ">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                      {modelData?.downloads ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-auto lg:w-[130px] items-end justify-start gap-2 font-bold text-Ubuntu ">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Last Modified
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                      {(modelData?.lastModified &&
                        new Date(modelData.lastModified).toLocaleDateString(
                          "en-US"
                        )) ??
                        "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-auto lg:w-[130px] items-end justify-start gap-2 font-bold text-Ubuntu ">
                      <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                        Likes
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                      {modelData?.likes ?? "No data available"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Social Links */}
            <div className="hidden lg:flex flex-wrap gap-2 font-Ubuntu text-[14px] md:text-[16px]">
              {tokenAddress.data && (
                <SocialLinkItem
                  text={shortenAddress(tokenAddress.data)}
                  icon={null}
                />
              )}
            </div>

            <div className="flex flex-col w-full">
              <div className="mt-4 md:mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                <div>
                  <span className="text-[#FFFFFF50] font-regular text-[18px] md:text-[21px]">
                    {tokenInfo.data && tokenInfo.data[4]["name"]} Biography
                  </span>
                  <p className="text-[#FFFFFF] font-regular text-[16px] md:text-[21px]">
                    {tokenInfo.data && tokenInfo.data[5]}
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
              <DataTable />
            </div>
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
        <Footer />
      </div>
    </main>
  );
}
