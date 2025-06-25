"use client";
import { DataTablePortfolio } from "@/components/data-table-portfolio";
import { HowWorksPopup } from "@/components/Popup/HowWorksPopup";
import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Spline from "@splinetool/react-spline";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAccount } from "wagmi";

export default function Home({
  params,
}: {
  params: { creator: string; model: string };
}) {
  const { address } = useAccount();

  const router = useRouter();

  const [isHowWorksOpen, setIsHowWorksOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "portfolio" | "transactions" | "models"
  >("portfolio");

  const handleTabChange = (tab: "portfolio" | "transactions" | "models") => {
    setActiveTab(tab);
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
      <div
        style={{ zoom: 0.8 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-30 lg:mt-16 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 rounded-[8px] w-full">
            <div className="overflow-x-auto">
              {/* Header */}
              <div className="w-full">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4 mb-8">
                  <div className="flex gap-4 mt-10">
                    {activeTab === "portfolio" ? (
                      <PrimaryButton name="Portfolio Page" />
                    ) : (
                      <SecondaryButton
                        name="Portfolio Page"
                        onClick={() => handleTabChange("portfolio")}
                      />
                    )}
                    {activeTab === "transactions" ? (
                      <PrimaryButton name="Transaction History" />
                    ) : (
                      <SecondaryButton
                        name="Transaction History"
                        onClick={() => handleTabChange("transactions")}
                      />
                    )}
                    {activeTab === "models" ? (
                      <PrimaryButton name="Models Created" />
                    ) : (
                      <SecondaryButton
                        name="Models Created"
                        onClick={() => handleTabChange("models")}
                      />
                    )}
                  </div>
                  <SecondaryButton name="Find More Models" />
                </div>
              </div>
              {/* Portfolio */}
              {activeTab === "portfolio" && (
                <DataTablePortfolio address={address as string} />
              )}
              {activeTab === "transactions" && <div>Transactions</div>}
              {activeTab === "models" && (
                <DataTablePortfolio
                  address={address as string}
                  filterAuthor={address as string}
                />
              )}
            </div>
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup
          isOpen={isHowWorksOpen}
          onClose={() => setIsHowWorksOpen(false)}
          router={router}
        />
        <Footer />
      </div>
    </main>
  );
}
