"use client";

import React from "react";
import "./test.css";

import Navbar from "./ui/Navbar";
import { StakingWidget } from "@trustswap/web-widgets";
import Footer from "./ui/Footer";

const chainId = 8453;
const poolAddress = "0x80F427afE376094122aDA221E49505f3fb3703F1";
const poolId = 1;

export function Staking() {
  return (
    <div className="text-[#fff] font-Ubuntu grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 mx-auto">
      <Navbar />
      <main className="flex lg:flex-row h-[100vh] flex-col mx-auto gap-5 mt-10 lg:mt-0 lg:row-start-2 row-start-4 items-center">
        <div className="rounded-[8px] bg-custom-gradient p-[2px]">
          {/* Gradient Border */}
          <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#000]">
            {/* Inner Card */}
            <div className="flex flex-col items-center justify-center min-h-[500px] bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px]">
              <StakingWidget
                chainId={chainId}
                poolId={poolId}
                stakingPoolAddress={poolAddress}
                themeConfig={{}}
              />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
