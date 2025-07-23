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
        bg-[#0B0B0B] border-[3px] border-[#484848] rounded-lg backdrop-blur-md"
    >
      <span className="text-[#FFFFFF] font-bold text-lg md:text-xl text-center w-full block">
        Token Data
      </span>
      <div
        className={`flex flex-row md:grid w-full md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 bg-[#151515] p-4 rounded-lg border-[3px] border-[#484848]`}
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
        <div className="hidden md:block">
          <TokenMetric label="Supply" value={tokenDetail?.TotalSupply || "0"} />
        </div>
        <div className="hidden md:block">
          <TokenMetric
            label="Circulating"
            value={tokenDetail?.CirculatingSupply || "0"}
          />
        </div>
      </div>
    </div>
  );
};

export default TokenDataBox;
