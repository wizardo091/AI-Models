"use client";

import Link from "next/link";

export default function StakingInfoBanner() {
  return (
    <div
      className="  top-0 left-0 h-auto w-full relative    py-[6px] bg-[#31C2B9] border-b border-l border-r border-[#31C2B932] backdrop-blur-[6px] bg-opacity-[32%] text-white  px-4 text-sm font-bold text-center shadow-md rounded-bl-[8px] rounded-br-[8px]"
      style={{ zIndex: 0 }}
    >
      <Link
        href="/stake"
        // href="https://launch.alpacanetwork.ai/dashboard"
        className="flex items-center justify-center text-[12px] px-[3px] md:text-[16px] lg:text-[16px] font-Inter underline  font-normal"
      >
        <img src="/stake-logo.svg" className="inline-block mr-2 h-5 w-5 " />
        Stake your $PACA for the best IMO Deals and Platform Access
      </Link>
    </div>
  );
}
