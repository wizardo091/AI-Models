import React from "react";
import { useMediaQuery } from "react-responsive";
import { Price } from "@/components/Price";
import { formatCurrency } from "@/lib/numbers";

const TokenMetric = ({ label, value, isPositive }: any) => (
  <div className="flex flex-col items-center text-center gap-1">
    <span className="text-[#FFFFFF50] text-xs md:text-sm font-medium w-full">
      {label}
    </span>
    <span
      className={`text-sm md:text-base font-semibold ${
        label === "24h Chg"
          ? isPositive
            ? "text-[#6FCFB2]"
            : "text-[#FF6B6B]"
          : "text-white"
      }`}
    >
      {value}
    </span>
  </div>
);

const TokenDataBox = ({ tokenDetail, holderCount, style }: any) => {
  const isMobile = useMediaQuery({ maxWidth: 767 });

  return (
    <div className="flex flex-col w-full gap-4" style={style}>
      <span className="text-[#FFFFFF] font-bold text-lg md:text-xl text-center w-full block">
        Token Data
      </span>
      <div
        className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"} gap-4 md:gap-6 bg-[#151515] p-3 md:p-4 rounded-lg border border-[#333]`}
      >
        {/* First Row */}
        <TokenMetric
          label="Price"
          value={<Price value={tokenDetail?.Price} />}
        />
        <TokenMetric
          label="Market Cap"
          value={
            tokenDetail?.MarketCap && !isNaN(tokenDetail.MarketCap)
              ? formatCurrency(tokenDetail.MarketCap)
              : "$0"
          }
        />
        <TokenMetric
          label="24h Chg"
          value={`${(tokenDetail?.hrChg24 || 0).toFixed(2)}%`}
          isPositive={tokenDetail?.hrChg24 >= 0}
        />
        <TokenMetric
          label="TVL"
          value={
            tokenDetail?.TVL && !isNaN(tokenDetail.TVL)
              ? formatCurrency(tokenDetail.TVL)
              : "$0"
          }
        />
        {/* Second Row */}
        <TokenMetric
          label="Total Supply"
          value={tokenDetail?.TotalSupply || "0"}
        />
        <TokenMetric
          label="Circulating"
          value={tokenDetail?.CirculatingSupply || "0"}
        />
        <TokenMetric
          label="Volume"
          value={
            tokenDetail?.Volume && !isNaN(tokenDetail.Volume)
              ? formatCurrency(tokenDetail.Volume)
              : "$0"
          }
        />
        <TokenMetric
          label="Holders"
          value={
            tokenDetail?.Holders?.toLocaleString("en-US") ||
            holderCount?.toLocaleString("en-US") ||
            "0"
          }
        />
      </div>
    </div>
  );
};

export default TokenDataBox;
