"use client";

import PacaModel from "@/components/PacaModel";
import Spline from "@splinetool/react-spline";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      <div
        className="absolute inset-0 z-0"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>
      <PacaModel />
    </main>
  );
}
