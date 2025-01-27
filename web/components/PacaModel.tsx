"use client";

import React, { useState } from "react";
import Navbar from "./ui/Navbar";
import Footer from "./ui/Footer";
import PrimaryButton from "./PrimaryButton";
import SecondaryButton from "./SecondaryButton";

import { DataTable } from "./data-table";
import HowWorksPopup from "./Popup/HowWorksPopup";

export default function PacaModel() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div
      style={{ zoom: 0.9 }}
      className="text-[#fff] font-Ubuntu    grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8  mx-auto  w-full"
    >
      <Navbar />
      <div className="flex justify-between flex-row md:gap-4 lg:gap-4 gap-2 mt-10 w-full">
        <div className="flex flex-row gap-2 ">
          <PrimaryButton name="Market Cap" />

          <SecondaryButton name="24hr Chg" />
          <SecondaryButton name="TVL" />
          <SecondaryButton name="Downloads" />
          <SecondaryButton name="Models" />
        </div>
        <div className="flex flex-row gap-2">
          <SecondaryButton
            name="Learn How It Works"
            onClick={() => setIsOpen(true)}
          />
        </div>
      </div>
      <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
      <main
        className=" flex lg:flex-row flex-col md:w-screen h-full  items-start   lg:w-full  mx-auto gap-5  lg:mt-32 lg:row-start-2 row-start-4   "
        style={{ zIndex: 1 }}
      >
        <DataTable />
      </main>
      <Footer />
    </div>
  );
}
