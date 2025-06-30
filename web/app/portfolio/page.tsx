"use client";

import { DataTablePortfolio } from "@/components/data-table-portfolio";
import { DataTableTransactions } from "@/components/data-table-transactions";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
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
          {activeTab === "transactions" && (
            <DataTableTransactions address={address as string} />
          )}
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
