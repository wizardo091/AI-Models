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
      className="text-[#fff] font-Ubuntu grid grid-rows-[auto_1fr_auto] items-center justify-items-center min-h-screen p-4 md:p-8 mx-auto w-full"
    >
      {/* Navbar */}
      <Navbar />

      {/* Popup */}
      <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />

      {/* Main Content */}
      <main
        className="flex flex-col w-full h-full items-start mx-auto gap-4 lg:gap-5 mt-16 lg:mt-28 px-4 md:px-6 lg:px-0"
        style={{ zIndex: 1 }}
      >
        {/* Button Group */}
        <div className="flex flex-col md:flex-row justify-between w-full gap-2 md:gap-4">
          {/* Left Buttons */}
          <div className="flex flex-row flex-wrap gap-2">
            <PrimaryButton name="Market Cap" />
            <SecondaryButton name="24hr Chg" />
            <SecondaryButton name="TVL" />
            <SecondaryButton name="Downloads" />
            <SecondaryButton name="Models" />
          </div>

          {/* Right Button */}
          <div className="flex flex-row gap-2">
            <SecondaryButton
              name="Learn How It Works"
              onClick={() => setIsOpen(true)}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="w-full overflow-x-auto">
          <DataTable />
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
