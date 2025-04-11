"use client";

import Footer from "@/components/ui/Footer";
import Spline from "@splinetool/react-spline";
import React, { useState, useEffect } from "react";
import Navbar from "@/components/ui/Navbar";

import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import { DataTableOrganisations } from "@/components/data-table-organisations";
import { HowWorksPopup } from "@/components/Popup/HowWorksPopup";

export default function Organisations() {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [marketCapFilter, setMarketCapFilter] = useState<string>("");
  const [singularityFilter, setSingularityFilter] = useState<boolean>(false);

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

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-40 lg:mt-32 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 w-full">
            {/* Button Group */}

            {/* Data Table */}
            <div className="w-full overflow-x-auto">
              <DataTableOrganisations />
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    </main>
  );
}
