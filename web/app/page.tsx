"use client";

import Footer from "@/components/ui/Footer";
import Spline from "@splinetool/react-spline";
import React, { useState, useEffect } from "react";
import Navbar from "@/components/ui/Navbar";

import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import { DataTable } from "@/components/data-table";
import { HowWorksPopup } from "@/components/Popup/HowWorksPopup";

export default function Home() {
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
    <main className="flex min-h-screen flex-col items-center justify-center">
      {/* 3D Background */}
      <div
        className="absolute inset-0 z-0 hidden lg:block"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content Container */}
      <div
        style={{ zoom: 0.8 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Popup - single instance for both first-time and manual triggering */}
        <HowWorksPopup isOpen={isPopupOpen} onClose={handleClosePopup} />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-40 lg:mt-32 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 w-full">
            {/* Button Group */}
            <div className="flex flex-row md:flex-row justify-between w-full gap-2 md:gap-4">
              {/* Left Buttons */}
              <div className="flex flex-row flex-wrap gap-2">
                {activeFilter === "Market Cap" ? (
                  <PrimaryButton
                    name="Market Cap"
                    onClick={() => setActiveFilter("Market Cap")}
                  />
                ) : (
                  <SecondaryButton
                    name="Market Cap"
                    onClick={() => setActiveFilter("Market Cap")}
                  />
                )}

                {activeFilter === "Singularity" ? (
                  <PrimaryButton
                    name="Singularity"
                    onClick={() => setActiveFilter("Singularity")}
                  />
                ) : (
                  <SecondaryButton
                    name="Singularity"
                    onClick={() => setActiveFilter("Singularity")}
                  />
                )}
              </div>

              {/* Right Button */}
              <div className="flex flex-row gap-2">
                <SecondaryButton
                  name="Learn How It Works"
                  onClick={() => setIsPopupOpen(true)}
                />
              </div>
            </div>

            {/* Data Table */}
            <div className="w-full overflow-x-auto">
              <DataTable />
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    </main>
  );
}
