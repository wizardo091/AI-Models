"use client";
import { useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import Link from "next/link";
import TradingViewChart from "@/components/TradingViewChart";

export default function Home() {
  // State
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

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
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-8 px-4 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex justify-between flex-row md:flex-col lg:flex-row gap-2 mt-20 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-2 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-9/12 md:w-full lg:w-9/12 xl:w-9/12">
            {/* Header Section */}
            <div className="flex flex-row items-center justify-between">
              {/* Logo */}
              <div className="flex flex-row w-[10%]">
                <img
                  src="./Deepseek.png"
                  alt="Deepseek"
                  className="w-[128px] h-[128px] rounded-full"
                />
              </div>

              {/* Title and Links */}
              <div className="flex flex-col w-[60%]">
                <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[32px]">
                  DeepSeek
                  <span className="text-[#FFFFFF50] text-[21px]">$DEEP</span>
                </div>
                <div className="flex flex-row w-full gap-2 font-Ubuntu text-[16px]">
                  0x1C4C...F463a3
                  <div className="flex flex-row gap-2">
                    <img src="./web.svg" alt="Copy" className="w-5 h-5" />
                    <img
                      src="./x-icon-white.svg"
                      alt="Copy"
                      className="w-5 h-5"
                    />
                    <img
                      src="./huggingface.svg"
                      alt="Copy"
                      className="w-5 h-5"
                    />
                  </div>
                </div>
              </div>

              {/* Market Cap */}
              <div className="flex flex-col w-[15%]">
                <div className="flex flex-row w-full items-end justify-end gap-2 font-bold text-Ubuntu text-[32px]">
                  <span className="text-[#FFFFFF50] font-regular text-[21px]">
                    Market Cap
                  </span>
                </div>
                <div className="flex flex-row w-full font-bold justify-end gap-2 font-Ubuntu text-[16px]">
                  120.31m
                </div>
              </div>

              {/* Created Date */}
              <div className="flex flex-col w-[15%]">
                <div className="flex flex-row w-full items-end justify-end gap-2 font-bold text-Ubuntu text-[32px]">
                  <span className="text-[#FFFFFF50] font-regular text-[21px]">
                    Created
                  </span>
                </div>
                <div className="flex flex-row w-ful font-bold justify-end gap-2 font-Ubuntu text-[16px]">
                  3 months ago
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="flex flex-row w-full">
              <TradingViewChart />
            </div>

            {/* Metrics Section */}
            <span className="text-[#FFFFFF50] text-[21px]">
              Hugging Face Metrics
            </span>

            <div className="flex flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
              {[1, 2, 3, 4, 5].map((_, index) => (
                <div key={index} className="flex flex-col">
                  <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                    <span className="text-[#FFFFFF50] font-regular text-[16px]">
                      Downloads
                    </span>
                  </div>
                  <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                    15.21m
                  </div>
                </div>
              ))}
            </div>

            {/* Tabs Section */}
            <div className="flex flex-col mt-5 w-full">
              <div className="flex flex-row gap-4">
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
                    <span className="text-[#FFFFFF50] font-regular text-[21px]">
                      DeepSeek Biography
                    </span>
                    <p className="text-[#FFFFFF] font-regular text-[21px]">
                      GAME empowers AI agents to operate autonomously,
                      processing inputs and generating responses while learning
                      from past interactions. It enhances decision-making by
                      leveraging long-term memory, including experiences,
                      reflections, and dynamic personality train.
                    </p>
                  </div>
                )}
                {activeSection === "holders" && (
                  <div className="text-white">
                    <div className="flex flex-col gap-2">
                      {[...Array(10)].map((_, index) => (
                        <div key={index} className="flex justify-between">
                          <span>{index + 1}. 0xfad4...788e2e</span>
                          <span className="text-[#FFFFFF50] font-regular text-[21px]">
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
          <div className="flex flex-col gap-3 w-3/12 md:w-full lg:w-3/12 xl:w-3/12">
            <div className="flex flex-col w-full items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
              <span className="text-[#FFFFFF]  font-bold text-[32px]">
                Swap
              </span>
              <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4 backdrop-blur-[12px] p-4">
                <div className="flex flex-col w-full items-center gap-4 justify-between relative">
                  {/* From Token */}
                  <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                    <div className="flex flex-row w-full items-center gap-2">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        From
                      </span>
                      <img src="./base-logo.svg" />{" "}
                      <span className="text-[#FFFFFF] font-bold text-[16px]">
                        Base
                      </span>
                    </div>
                    <div className="flex flex-row w-full items-center justify-between gap-2">
                      <div className="flex flex-row items-center gap-2">
                        <img src="./alpaca.png" className="w-[38px] h-[38px]" />
                        <span className="text-[#FFFFFF] font-bold text-[16px]">
                          PACA
                        </span>
                      </div>
                      <span className="text-[#FFFFFF50] font-bold text-[16px]">
                        0
                      </span>
                    </div>
                  </div>

                  {/* Swap Icon */}
                  <img
                    src="./swap.svg"
                    className="absolute top-[50%] transform -translate-y-1/2 z-10"
                  />

                  {/* To Token */}
                  <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                    <div className="flex flex-row w-full items-center gap-2">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        To
                      </span>
                      <img src="./base-logo.svg" />{" "}
                      <span className="text-[#FFFFFF] font-bold text-[16px]">
                        Base
                      </span>
                    </div>

                    <div className="flex flex-row w-full items-center justify-between gap-2">
                      <div className="flex flex-row items-center gap-2">
                        <img
                          src="./Deepseek.png"
                          className="w-[38px] h-[38px]"
                        />
                        <span className="text-[#FFFFFF] font-bold text-[16px]">
                          DEEP
                        </span>
                      </div>
                      <span className="text-[#FFFFFF50] font-bold text-[16px]">
                        0
                      </span>
                    </div>
                  </div>
                </div>

                {/* Connect Wallet Button */}
                <div className="flex flex-row w-full items-center justify-center">
                  <PrimaryButton name="Connect Wallet" />
                </div>
              </div>
            </div>
            <div className="flex flex-col w-full items-start p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
              <span className="text-[#FFFFFF]  font-bold text-[16px] items-center justify-center">
                Token Data
              </span>
              <div className="flex flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                    <span className="text-[#FFFFFF50] font-regular text-[16px]">
                      MC
                    </span>
                  </div>
                  <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                    $185.21m
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                    <span className="text-[#FFFFFF50] font-regular text-[16px]">
                      24h Chg
                    </span>
                  </div>
                  <div className="flex flex-row w-full font-bold justify-start text-[#6FCFB2] gap-2 font-Ubuntu text-[16px]">
                    +21.73%
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                    <span className="text-[#FFFFFF50] font-regular text-[16px]">
                      TVL
                    </span>
                  </div>
                  <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                    $15.63m
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                    <span className="text-[#FFFFFF50] font-regular text-[16px]">
                      Holders
                    </span>
                  </div>
                  <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                    130,047
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-col w-full   p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
              <span className="text-[#FFFFFF]  font-bold text-[16px] items-center justify-center">
                Developer
              </span>
              <div className="flex flex-col border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
                <Link
                  href={`/user`}
                  className="flex flex-row  items-center justify-start gap-2"
                >
                  <img
                    src="./Deepseek.png"
                    alt="Deepseek"
                    className="w-[38px] h-[38px] rounded-full"
                  />
                  <div className="flex flex-col items-center justify-center">
                    <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[32px]">
                      DeepSeek
                    </div>
                    <span className="text-[#FFFFFF50] text-[12px]">
                      0x140591903f35375AA78B01272882C2De3AeFE21c
                    </span>
                  </div>
                </Link>

                <div className="flex flex-row w-full items-center justify-start gap-2 mt-4">
                  <span className="text-[#FFFFFF50] text-[12px] border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                    BSCScan
                  </span>
                  <span className="text-[#FFFFFF50]  text-[12px] border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2 ">
                    View Profile
                  </span>
                  <div className="flex flex-row  gap-2 font-Ubuntu text-[16px]">
                    <div className="flex flex-row gap-2">
                      <img src="./web.svg" alt="Copy" className="w-5 h-5" />
                      <img
                        src="./x-icon-white.svg"
                        alt="Copy"
                        className="w-5 h-5"
                      />
                      <img
                        src="./huggingface.svg"
                        alt="Copy"
                        className="w-5 h-5"
                      />
                    </div>
                  </div>
                </div>
              </div>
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
