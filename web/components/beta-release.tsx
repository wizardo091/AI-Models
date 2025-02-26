import { AlertTriangle } from "lucide-react";

export default function BetaLabel() {
  return (
    <div
      // className="  top-0 left-0 h-auto w-full relative    py-[6px] bg-yellow-400 border-b border-l border-r border-[#31C2B932] backdrop-blur-[6px] bg-opacity-[32%] text-white  px-4 text-sm font-bold text-center shadow-md rounded-bl-[8px] rounded-br-[8px]"
      style={{ zIndex: 0 }}
      className=" top-0 left-0 w-full h-auto relative z-50 bg-yellow-400 border-b border-l border-r border-[#31C2B932] backdrop-blur-[6px]  shadow-md rounded-bl-[8px] rounded-br-[8px] text-black py-1 px-2 text-sm font-bold text-center shadow-md"
    >
      <AlertTriangle className="inline-block mr-2 h-4 w-4" />
      Beta Release: The website is in early development.{" "}
      <a
        target="_blank"
        href="https://discord.com/channels/1279031414876147773/1344124351003230319"
        className="text-blue-700"
      >
        Feedback?
      </a>
    </div>
  );
}
