"use client";

import PacaModel from "@/components/PacaModel";
import Footer from "@/components/ui/Footer";
import Spline from "@splinetool/react-spline";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center w-full">
      <div
        className="absolute inset-0 z-10 h-[132vh] lg:w-full w-[123%] overflow-visible"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      <PacaModel />
    </main>
  );
}
