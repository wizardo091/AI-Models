import { cn } from "@/lib/utils";
import { Download } from "lucide-react";

interface ProjectCardProps {
  title: string;
  type: string;
  TVL: string;

  img: string;
}

export default function ProjectCard({
  title,
  type,
  TVL,
  img,
}: ProjectCardProps) {
  return (
    <div
      className={cn(
        " border-2 border-[#FFFFFF20] backdrop-blur-[12px] rounded-lg p-4 flex flex-col items-center transition-all hover:scale-[1.02]"
      )}
    >
      <div className="w-24 h-24 mb-4">
        <img src={img} />
      </div>

      <h3 className="text-lg font-medium mb-1">{title}</h3>

      <div
        className={cn(
          "text-xs px-2 py-0.5 rounded-full mb-3",
          type === "Company" ? "bg-[#222]" : "bg-[#333]"
        )}
      >
        {type}
      </div>

      <div className="flex items-center text-sm text-gray-400">
        {/* <Download className="h-3 w-3 mr-1" /> */}
        TVL {TVL}
      </div>
    </div>
  );
}
