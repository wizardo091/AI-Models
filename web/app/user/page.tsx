"use client";
import { useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";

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
        <div className="flex justify-between flex-row gap-2 mt-20 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-2 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full">
            {/* Header Section */}
            <div className="flex flex-row items-center justify-between">
              {/* Logo */}
              <div className="flex flex-row items-center gap-4">
                <img
                  src="./Deepseek.png"
                  alt="Deepseek"
                  className="w-[128px] h-[128px] rounded-full"
                />
                <div className="flex flex-col ">
                  <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[32px]">
                    DeepSeek
                  </div>
                  <span className="text-[#FFFFFF50] text-[32px] font-bold">
                    $DEEP
                  </span>
                  <div className="flex flex-row w-full gap-2 font-Ubuntu text-[16px]">
                    <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                      Company
                    </div>
                    <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                      Edit Profile
                    </div>
                  </div>
                </div>
              </div>

              {/* Market Cap */}
              <div className="flex flex-col  ">
                {" "}
                {/* Metrics Section */}
                <span className="text-[#FFFFFF50] text-[21px] text-end">
                  Hugging Face Metrics
                </span>
                <div className="flex flex-row gap-3 justify-between items-center p-2  backdrop-blur-[12px] w-full">
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>

                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>

                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>
                </div>
                <div className="flex flex-row gap-3 justify-between items-center p-2  backdrop-blur-[12px] w-full">
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>

                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>

                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>
                  <div className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2">
                    <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[32px]">
                      <span className="text-[#FFFFFF50] font-regular text-[16px]">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[16px]">
                      15.21m
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-row w-full gap-2 font-Ubuntu text-[16px]">
              <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                <span className="text-[#FFFFFF] font-regular text-[16px]">
                  0x1C4C...F463a3
                </span>
              </div>
              <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                <img src="./web.svg" alt="Copy" className="w-5 h-5" />
                <span className="text-[#FFFFFF] font-regular text-[16px]">
                  deepseek.ai
                </span>
              </div>
              <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                <img src="./x-icon-white.svg" alt="Copy" className="w-5 h-5" />
                <span className="text-[#FFFFFF] font-regular text-[16px]">
                  @deepseek
                </span>
              </div>
              <div className="flex flex-row gap-2 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
                <img src="./huggingface.svg" alt="Copy" className="w-5 h-5" />
                <span className="text-[#FFFFFF] font-regular text-[16px]">
                  DeepSeek
                </span>
              </div>
            </div>

            <div className="flex flex-col  w-full">
              <div className="mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                <div className="">
                  <span className="text-[#FFFFFF50] font-regular text-[21px]">
                    DeepSeek Biography
                  </span>
                  <p className="text-[#FFFFFF] font-regular text-[21px]">
                    GAME empowers AI agents to operate autonomously, processing
                    inputs and generating responses while learning from past
                    interactions. It enhances decision-making by leveraging
                    long-term memory, including experiences, reflections, and
                    dynamic personality train.
                  </p>
                </div>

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
            <div className="flex flex-row items-center justify-between w-full">
              <span className="text-[#FFFFFF50] font-regular text-[21px]">
                Models (63)
              </span>
              <SecondaryButton name="Add More Models" />
            </div>
            <DataTable />
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
        <Footer />
      </div>
    </main>
  );
}
