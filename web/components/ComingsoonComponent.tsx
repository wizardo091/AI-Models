"use client";

import React from "react";

import Navbar from "./ui/Navbar";

export function ComingsoonComponent() {
  return (
    <div className="text-[#fff] font-Ubuntu    grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8  mx-auto ">
      <Navbar />
      <main className=" flex lg:flex-row flex-col  mx-auto gap-5 mt-10 lg:mt-0 lg:row-start-2 row-start-4 items-center  ">
        <div
          className={`flex flex-col items-center lg:justify-center  mt-5 h-screen 
             bg-contain bg-no-repeat bg-center  `}
        >
          <span className=" font-bold text-[48px] items-center text-center">
            Coming Soon
          </span>
        </div>
      </main>
      <footer className="lg:row-start-3 row-start-6 mt-10 lg:mt-0 flex gap-6 flex-wrap items-center  justify-center">
        <div className="flex flex-col items-center  justify-center">
          <div className="flex flex-col">
            <img src="/alpaca-faded-icon.svg" />
          </div>
          <div className="flex font-Ubuntu text-[16px] text-[#FFFFFF33]">
            © 2024 Alpaca Network. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
