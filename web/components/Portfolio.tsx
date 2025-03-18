"use client";

import React, { useState, useEffect } from "react";
import Navbar from "./ui/Navbar";
import Footer from "./ui/Footer";
import PrimaryButton from "./PrimaryButton";

import { DataTablePortfolio } from "./data-table-portfolio";
import { HowWorksPopup } from "./Popup/HowWorksPopup";

export default function PacaModel() {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>("Market Cap");

  // Check for first-time visit on component mount
  useEffect(() => {
    // Check if popup has been shown before
    const hasPopupBeenShown = localStorage.getItem("howWorksPopupShown");

    if (!hasPopupBeenShown) {
      // If popup hasn't been shown, show it now
      setIsPopupOpen(true);
    }
  }, []);

  // Handle closing the popup
  const handleClosePopup = () => {
    setIsPopupOpen(false);
    // Set flag in localStorage to remember that it's been shown
    localStorage.setItem("howWorksPopupShown", "true");
  };

  return (
    <div className="text-[#fff] font-Ubuntu grid grid-rows-[auto_1fr_auto] h-[130vh] items-center justify-items-center min-h-screen p-4 mt-5 mx-auto w-full">
      {/* Navbar */}
      <Navbar />

      {/* Popup - single instance for both first-time and manual triggering */}
      <HowWorksPopup isOpen={isPopupOpen} onClose={handleClosePopup} />

      {/* Main Content */}
      <main
        className="flex flex-col w-full h-full items-start mx-auto gap-4 lg:gap-5 mt-60 lg:mt-56 md:mt-60 px-4 md:px-6 lg:px-0"
        style={{ zIndex: 1 }}
      >
        {/* Button Group */}
        <div className="flex flex-row md:flex-row justify-between w-full gap-2 md:gap-4">
          {/* Left Buttons */}
          <div className="flex flex-row flex-wrap gap-2">
            <PrimaryButton
              name="Portfolio Page"
              onClick={() => setActiveFilter("Portfolio Page")}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="w-full overflow-x-auto">
          <DataTablePortfolio />
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
