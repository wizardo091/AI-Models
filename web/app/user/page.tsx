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
                  src="./Deepseek.png"
                  alt="Deepseek"
                  className="w-[96px] h-[96px] md:w-[128px] md:h-[128px] rounded-full"
                />
                <div className="flex flex-col">
                  <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-[24px] md:text-[32px]">
                    DeepSeek
                  </div>
                  <span className="text-[#FFFFFF50] text-[24px] md:text-[32px] font-bold">
                    $DEEP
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
                {socialLinks.map((item, index) => (
                  <SocialLinkItem
                    key={index}
                    text={item.text}
                    icon={item.icon}
                  />
                ))}
              </div>

              {/* Market Cap */}
              <div className="flex flex-col w-full md:w-auto ">
                <span className="text-[#FFFFFF50] text-[18px] md:text-[21px] text-start  md:text-center lg:text-end">
                  Hugging Face Metrics
                </span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 p-2 backdrop-blur-[12px] w-full">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2"
                    >
                      <div className="flex flex-row w-auto lg:w-[145px] items-end justify-start gap-2 font-bold text-Ubuntu ">
                        <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px] lg:text-[18px]">
                          Downloads
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                        15.21m
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 p-2 backdrop-blur-[12px] w-full">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="flex flex-col border-opacity-20 border border-[#FFFFFF50] rounded-[8px] p-2"
                    >
                      <div className="flex flex-row w-full items-end justify-start gap-2 font-bold text-Ubuntu text-[24px] md:text-[32px]">
                        <span className="text-[#FFFFFF50] font-regular text-[14px] md:text-[16px]">
                          Downloads
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-start gap-2 font-Ubuntu text-[14px] md:text-[16px]">
                        15.21m
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop Social Links */}
            <div className="hidden lg:flex flex-wrap gap-2 font-Ubuntu text-[14px] md:text-[16px]">
              {socialLinks.map((item, index) => (
                <SocialLinkItem key={index} text={item.text} icon={item.icon} />
              ))}
            </div>

            <div className="flex flex-col w-full">
              <div className="mt-4 md:mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                <div>
                  <span className="text-[#FFFFFF50] font-regular text-[18px] md:text-[21px]">
                    DeepSeek Biography
                  </span>
                  <p className="text-[#FFFFFF] font-regular text-[16px] md:text-[21px]">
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
