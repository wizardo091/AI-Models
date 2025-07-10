"use client";

import { DataTable } from "@/components/data-table";
import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";
import Spline from "@splinetool/react-spline";

export default function Home() {
  return (
    <div className="mt-24 w-full">
      <DataTable />
    </div>
  );
}
