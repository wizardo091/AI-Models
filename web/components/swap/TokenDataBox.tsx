import React from "react";
import { formatCurrency } from "@/lib/numbers";

const TokenMetric = ({ label, value }: any) => (
  <div className="flex flex-col items-center text-center text-lg">
    <span className="text-[#FFFFFF50]">{label}</span>
    <span className={`font-semibold`}>{value}</span>
  </div>
);

const TokenDataBox = ({ tokenDetail, holderCount }: any) => {
  return (
    <div
      className="flex flex-col w-full p-5 md:p-[30px] gap-3 justify-between items-center
        bg-white/5 border border-[#484848] rounded-lg backdrop-blur-md"
    >
      <span className="text-[#FFFFFF] font-bold text-lg md:text-xl text-center w-full block">
        Token Data
      </span>
      <div
        className={`grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 bg-[#151515] p-3 md:p-4 rounded-lg border border-[#333]`}
      >
        <TokenMetric
          label="MCAP"
          value={
            tokenDetail?.MarketCap && !isNaN(tokenDetail.MarketCap)
              ? formatCurrency(tokenDetail.MarketCap)
              : "$0"
          }
        />
        <TokenMetric
          label="TVL"
          value={
            tokenDetail?.TVL && !isNaN(tokenDetail.TVL)
              ? formatCurrency(tokenDetail.TVL)
              : "$0"
          }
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
        <TokenMetric label="Supply" value={tokenDetail?.TotalSupply || "0"} />
        <TokenMetric
          label="Circulating"
          value={tokenDetail?.CirculatingSupply || "0"}
        />
      </div>
    </div>
  );
};

export default TokenDataBox;
