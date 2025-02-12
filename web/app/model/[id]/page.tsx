"use client";

import { useState, useEffect, useRef } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import Link from "next/link";
import TradingViewChart from "@/components/TradingViewChart";

import { useReadContract, useWriteContract } from "wagmi";
import FERC20 from "@/abi/FERC20.json";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";

import { CustomButton } from "@/components/CustomButton";
import { useAccount } from "wagmi";
import { parseEther } from "viem";
import { ModelData } from "@/app/types/ModelDataType";

export default function Home({ params }: { params: { id: string } }) {
  const account = useAccount();
  const { data: hash, writeContract } = useWriteContract();

  const [isOpen, setIsOpen] = useState(false);
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

  const [modelData, setModelData] = useState<ModelData>();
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

  const handleSwapTokens = () => {
    // Logic to swap token positions and amounts
    const tempAmount = fromAmount;
    setFromAmount(toAmount);
    setToAmount(tempAmount);
  };

  const handleSwap = () => {
    // Logic to handle the swap transaction
    if (isBuyMode) {
      // Handle buy
      console.log("Buy");
      console.log("from amount ", fromAmount);
      console.log("to amount ", toAmount);

      // Approve PacaAI token to Router Contract
      writeContract({
        address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
        abi: PacaAI.abi,
        functionName: "approve",
        args: [ENVS.ROUTER__CONTRACT_ADDRESS, parseEther(fromAmount)],
      });
      // Buy Token
      writeContract({
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: "buy",
        args: [parseEther(fromAmount), tokenAddress.data],
      });
    } else {
      // Handle sell
      console.log("Sell");
      console.log("from amount ", fromAmount);
      console.log("to amount ", toAmount);

      // Approve Agent token to Router Contract
      writeContract({
        address: tokenAddress.data as `0x${string}`,
        abi: FERC20.abi,
        functionName: "approve",
        args: [ENVS.ROUTER__CONTRACT_ADDRESS, parseEther(fromAmount)],
      });
      // Sell Token
      writeContract({
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: "sell",
        args: [parseEther(fromAmount), tokenAddress.data],
      });
    }
  };
  // Main Layout
  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0" style={{ pointerEvents: "none" }}>
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content Container */}
      <div
        style={{ zoom: 0.9 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row gap-4 mt-20 w-full">
          {!modelData?.downloads && (
            <div className="h-screen w-full">
              <div className="flex flex-col  items-center font-bold gap-4 text-white border-[#fff] border-opacity-20 border rounded-[8px] w-full p-4">
                No data available
              </div>
            </div>
          )}
          {modelData?.downloads && (
            <>
              {/* Left Column */}
              <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  {/* Logo */}
                  <div className="flex justify-center md:justify-start w-full md:w-auto">
                    <img
                      src={tokenInfo.data && tokenInfo.data[6]}
                      className="w-16 h-16 md:w-32 md:h-32 rounded-full"
                    />
                  </div>

                  {/* Title and Links */}
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto">
                    <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                      {tokenInfo.data && tokenInfo.data[4]["name"]}
                      <span className="text-[#FFFFFF50] text-lg md:text-xl">
                        ${tokenInfo.data && tokenInfo.data[4]["ticker"]}
                      </span>
                    </div>
                    <div className="flex flex-row items-center gap-2 font-Ubuntu text-sm md:text-base">
                      {tokenAddress.data}
                      <div className="flex flex-row gap-2">
                        <img
                          src="../web.svg"
                          alt="Copy"
                          className="w-4 h-4 md:w-5 md:h-5"
                        />
                        <img
                          src="../x-icon-white.svg"
                          alt="Copy"
                          className="w-4 h-4 md:w-5 md:h-5"
                        />
                        <img
                          src="../huggingface.svg"
                          alt="Copy"
                          className="w-4 h-4 md:w-5 md:h-5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Market Cap and Created Date */}
                  <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                    <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                      <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                        Market Cap
                      </span>
                    </div>
                    <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                      120.31m
                    </div>
                  </div>

                  <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                    <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                      <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                        Created
                      </span>
                    </div>
                    <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                      3 months ago
                    </div>
                  </div>
                </div>

                {/* Chart Section */}
                <div className="flex flex-row w-full mt-4">
                  <TradingViewChart />
                </div>

                {/* Metrics Section */}
                <span className="text-[#FFFFFF50] text-lg md:text-xl mt-4">
                  Hugging Face Metrics
                </span>

                <div className="flex flex-col md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full mt-2">
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.downloads ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Last Modified
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.lastModified ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Likes
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.likes ?? "No data available"}
                    </div>
                  </div>
                </div>

                {/* Tabs Section */}
                <div className="flex flex-col mt-5 w-full">
                  <div className="flex flex-row gap-2 md:gap-4 overflow-x-auto">
                    {["biography", "holders", "models"].map((section) =>
                      section === activeSection ? (
                        <PrimaryButton
                          key={section}
                          name={
                            section === "holders"
                              ? "Holders (130,012)"
                              : section === "models"
                                ? "Models (63)"
                                : "Biography"
                          }
                        />
                      ) : (
                        <SecondaryButton
                          key={section}
                          onClick={() =>
                            setActiveSection(
                              section as "biography" | "holders" | "models"
                            )
                          }
                          name={
                            section === "holders"
                              ? "Holders (130,012)"
                              : section === "models"
                                ? "Models (63)"
                                : "Biography"
                          }
                        />
                      )
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                    {activeSection === "biography" && (
                      <div className="">
                        <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                          {tokenInfo.data && tokenInfo.data[4]["name"]}{" "}
                          Biography
                        </span>
                        <p className="text-[#FFFFFF] font-regular text-sm md:text-base">
                          {tokenInfo.data && tokenInfo.data[5]}
                        </p>
                      </div>
                    )}
                    {activeSection === "holders" && (
                      <div className="text-white">
                        <div className="flex flex-col gap-2">
                          {[...Array(10)].map((_, index) => (
                            <div key={index} className="flex justify-between">
                              <span>{index + 1}. 0xfad4...788e2e</span>
                              <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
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
              </div>

              {/* Right Column - Swap Section */}
              <div className="flex flex-col gap-4 w-full lg:w-3/12">
                <div className="flex flex-col w-full items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl">
                    Swap
                  </span>
                  <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4 backdrop-blur-[12px] p-4">
                    <div className="flex flex-col w-full items-center gap-4 justify-between relative">
                      {/* From Token */}
                      <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                        <div className="flex flex-row w-full items-center gap-2">
                          <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                            From
                          </span>
                          <img src="../base-logo.svg" />{" "}
                          <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                            Base
                          </span>
                        </div>
                        <div className="flex flex-row w-full items-center justify-between gap-2">
                          <div className="flex flex-row items-center gap-2">
                            {isBuyMode ? (
                              <img
                                src="../alpaca.png"
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            ) : (
                              <img
                                src={tokenInfo.data && tokenInfo.data[6]}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {isBuyMode
                                ? "PACA "
                                : tokenInfo.data && tokenInfo.data[4]["ticker"]}
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="0.0"
                            className="bg-transparent text-[#FFFFFF] font-bold text-sm md:text-base text-right w-[120px] focus:outline-none"
                            value={fromAmount}
                            onChange={(e) => setFromAmount(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Swap Icon */}
                      <div
                        className="absolute top-[50%] transform -translate-y-1/2 z-10 cursor-pointer"
                        onClick={() => {
                          setIsBuyMode((prev) => !prev);
                          handleSwapTokens();
                        }}
                      >
                        <img src="../swap.svg" className="" />
                      </div>

                      {/* To Token */}
                      <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                        <div className="flex flex-row w-full items-center gap-2">
                          <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                            To
                          </span>
                          <img src="../base-logo.svg" />{" "}
                          <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                            Base
                          </span>
                        </div>

                        <div className="flex flex-row w-full items-center justify-between gap-2">
                          <div className="flex flex-row items-center gap-2">
                            {!isBuyMode ? (
                              <img
                                src="../alpaca.png"
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            ) : (
                              <img
                                src={tokenInfo.data && tokenInfo.data[6]}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {!isBuyMode
                                ? "PACA "
                                : tokenInfo.data && tokenInfo.data[4]["ticker"]}
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="0.0"
                            className="bg-transparent text-[#FFFFFF] font-bold text-sm md:text-base text-right w-[120px] focus:outline-none"
                            value={toAmount}
                            disabled
                          />
                        </div>
                      </div>
                    </div>

                    {/* Connect Wallet Button */}
                    <div className="flex flex-row w-full items-center justify-center">
                      {account.status === "disconnected" ? (
                        <CustomButton />
                      ) : (
                        <PrimaryButton
                          name={`${isBuyMode ? "Buy" : "Sell"}`}
                          onClick={() => {
                            handleSwap();
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col w-full items-start p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
                    Token Data
                  </span>
                  <div className="flex flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          MC
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $
                        {tokenInfo.data &&
                          (
                            Number(tokenInfo.data[4]["marketCap"]) / 1e18
                          ).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          24h Chg
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center text-[#6FCFB2] gap-2 font-Ubuntu text-sm md:text-base">
                        {tokenInfo.data &&
                          (
                            ((Number(tokenInfo.data[4]["price"]) -
                              Number(tokenInfo.data[4]["prevPrice"])) /
                              Number(tokenInfo.data[4]["prevPrice"])) *
                            100
                          ).toFixed(2)}
                        %
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          TVL
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $
                        {tokenInfo.data &&
                          (
                            Number(tokenInfo.data[4]["liquidity"]) / 1e18
                          ).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          Holders
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        130,047
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col w-full p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
                    Developer
                  </span>
                  <div className="flex flex-col border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
                    <Link
                      href={`/user`}
                      className="flex flex-row items-center justify-start gap-2"
                    >
                      <img
                        src={tokenInfo.data && tokenInfo.data[6]}
                        className="w-8 h-8 md:w-10 md:h-10 rounded-full"
                      />
                      <div className="flex flex-col items-start justify-center">
                        <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                          {tokenInfo.data && tokenInfo.data[4]["name"]}
                        </div>
                        <span className="text-[#FFFFFF50] text-xs md:text-sm">
                          {tokenAddress.data}
                        </span>
                      </div>
                    </Link>

                    <div className="flex flex-row w-full items-center justify-start gap-2 mt-4">
                      <span className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                        BSCScan
                      </span>
                      <span className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                        View Profile
                      </span>
                      <div className="flex flex-row gap-2 font-Ubuntu text-sm md:text-base">
                        <div className="flex flex-row gap-2">
                          <img
                            src="../web.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../x-icon-white.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../huggingface.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
        <Footer />
      </div>
    </main>
  );
}
