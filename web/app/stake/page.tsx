"use client";
import { useState } from "react";
import { Staking } from "@/components/stake";
import Spline from "@splinetool/react-spline";

export default function Home() {
  const [showPopup, setShowPopup] = useState(true);

  const handleProceed = () => {
    window.location.href = "https://launch.alpacanetwork.ai/dashboard";
  };

  const handleClose = () => {
    setShowPopup(false);
  };

  return (
    <main className="flex min-h-screen h-[100vh] flex-col items-center justify-center">
      <div className="absolute inset-0 z-0" style={{ pointerEvents: "none" }}>
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>
      {showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-xl">
          <div className="rounded-[8px] bg-custom-gradient p-[2px]">
            <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#000]">
              {/* Inner Card */}
              <div className="flex flex-col items-center justify-center p-10 bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px]">
                <h2 className="text-lg font-semibold mb-4">
                  Do you want to proceed for KYC-based staking?
                </h2>
                <div className="flex justify-center gap-4">
                  <div className="rounded-[5px] bg-custom-gradient p-[2px]">
                    <div className="rounded-[5px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#000]">
                      <button className=" w-20 h-10" onClick={handleProceed}>
                        Yes
                      </button>
                    </div>
                  </div>
                  <div className="rounded-[5px] bg-gray-700 p-[2px]">
                    <div className="rounded-[5px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#000]">
                      <button className=" w-20 h-10" onClick={handleClose}>
                        No
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <Staking />
    </main>
  );
}
