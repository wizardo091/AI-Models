import React from "react";
import { cn } from "@/lib/utils";

import { Card, CardContent } from "@/components/ui/card";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

import PrintSentence from "./PrintSentence";

export function ChatMessage({ role, content }: ChatMessageProps) {
  content = content.replace(
    /\[([^\]]+)\]\(([^\)]+)\)/,
    '<a target="_blank" style="color:blue;text-decoration:underline;" href="$2">$1</a>'
  );

  return (
    <Card
      style={{ animationTimingFunction: `steps(${content.length}, end)` }}
      className={cn(
        "text-[24px] bg-transparent ",

        role === "user"
          ? "  text-[#FFFFFF50] border-none"
          : "mr-auto text-[#FFF]  border-none"
      )}
    >
      <CardContent className="p-3 break-words whitespace-normal">
        <div className="text-sm">
          {role === "user" ? content : <PrintSentence sentence={content} />}
        </div>
      </CardContent>
    </Card>
  );
}
