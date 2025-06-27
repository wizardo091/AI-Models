"use client";

import { DataTablePortfolio } from "@/components/data-table-portfolio";
import { GradientButton } from "@/components/ui/button";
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
                {activeTab === "portfolio" ? (
                  <GradientButton name="Portfolio Page" variant="primary" />
                ) : (
                  <GradientButton
                    name="Portfolio Page"
                    onClick={() => handleTabChange("portfolio")}
                    variant="secondary"
                  />
                )}
                {activeTab === "transactions" ? (
                  <GradientButton
                    name="Transaction History"
                    variant="primary"
                  />
                ) : (
                  <GradientButton
                    name="Transaction History"
                    onClick={() => handleTabChange("transactions")}
                    variant="secondary"
                  />
                )}
                {activeTab === "models" ? (
                  <GradientButton name="Models Created" variant="primary" />
                ) : (
                  <GradientButton
                    name="Models Created"
                    onClick={() => handleTabChange("models")}
                    variant="secondary"
                  />
                )}
              </div>
              <GradientButton name="Find More Models" variant="secondary" />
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
  );
}
