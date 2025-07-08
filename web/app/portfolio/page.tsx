"use client";

import { DataTablePortfolio } from "@/components/data-table-portfolio";
import { GradientButton } from "@/components/ui/button";
import { DataTableTransactions } from "@/components/data-table-transactions";
import { useState } from "react";
import { useAccount } from "wagmi";

export default function Home({
  params,
}: {
  params: { creator: string; model: string };
}) {
  const { address } = useAccount();
  const [activeTab, setActiveTab] = useState<
    "portfolio" | "transactions" | "models"
  >("portfolio");

  const handleTabChange = (tab: "portfolio" | "transactions" | "models") => {
    setActiveTab(tab);
  };

  // Main Layout
  return (
    <div className="flex flex-col lg:flex-row justify-between gap-4 mt-30 lg:mt-16 w-full">
      {/* Left Column */}
      <div className="flex flex-col gap-4 rounded-[8px] w-full">
        <div className="overflow-x-auto">
          {/* Header */}
          <div className="w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4 mb-8">
              <div className="flex gap-4 mt-10">
                <GradientButton
                  name="Portfolio Page"
                  isActive={activeTab === "portfolio"}
                  onClick={() => handleTabChange("portfolio")}
                />
                <GradientButton
                  name="Transaction History"
                  isActive={activeTab === "transactions"}
                  onClick={() => handleTabChange("transactions")}
                />
                <GradientButton
                  name="Models Created"
                  isActive={activeTab === "models"}
                  onClick={() => handleTabChange("models")}
                />
              </div>
              <GradientButton name="Find More Models" />
            </div>
          </div>
          {/* Portfolio */}
          {activeTab === "portfolio" && (
            <DataTablePortfolio tab={activeTab} address={address as string} />
          )}
          {activeTab === "transactions" && (
            <DataTableTransactions address={address as string} />
          )}
          {activeTab === "models" && (
            <DataTablePortfolio
              tab={activeTab}
              address={address as string}
              filterAuthor={address as string}
            />
          )}
        </div>
      </div>
    </div>
  );
}
