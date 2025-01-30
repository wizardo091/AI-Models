import { NextRequest, NextResponse } from "next/server";
import dotenv from "dotenv";
import { Content } from "../system-prompt";
import * as Langtrace from "@langtrase/typescript-sdk";
import OpenAI from "openai";

dotenv.config();
Langtrace.init({
  api_key: process.env.LANGTRACE_API_KEY,
  instrumentations: {
    openai: OpenAI
  }
});


const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: `system`,
          content: Content,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    return NextResponse.json({
      response: completion.choices[0].message.content,
    });
  } catch (error) {
    console.error("Error with OpenAI API:", error);

    if (error === "insufficient_quota") {
      return NextResponse.json(
        {
          error:
            "You have exceeded your quota. Please check your OpenAI account limits or try again later.",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}