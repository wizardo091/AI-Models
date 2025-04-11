import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const Card: React.FC<{ data: { token: any } }> = ({ data }) => {
  const [showFullDescription, setShowFullDescription] = useState(false);
  const { token } = data;

  const extractCreatorAndModel = (website: string) => {
    const match = website?.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
    if (match) {
      return { creator: match[1], model: match[2] };
    }
    return { creator: "", model: "" };
  };

  const { creator, model } = extractCreatorAndModel(token.website);

  return (
    <div className="relative z-10 flex flex-col items-center justify-center hover:bg-[#000] hover:bg-[url('/card-bg.png')] bg-cover overflow-hidden rounded-[7px] bg-tran p-4 h-full">
      {token.imgurl && (
        <div className="mb-2 w-12 h-12 relative">
          <Image
            src={token.imgurl}
            alt={`${token.Token} logo`}
            layout="fill"
            objectFit="contain"
          />
        </div>
      )}
      <h2 className="font-bold text-[30px] flex text-center text-[#fff]">
        {token.Token}
      </h2>
      <div className="flex flex-row gap-2 mb-2">
        <div className="flex flex-col items-center">
          <span className="text-[14px] text-[#FFFFFF50]">Market Cap</span>
          <span className="font-bold text-[16px] text-white">
            {token.MarketCap}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[14px] text-[#FFFFFF50]">24h Change</span>
          <span
            className={`font-bold text-[16px] ${token.hrChg24.includes("-") ? "text-red-500" : "text-green-500"}`}
          >
            {token.hrChg24}
          </span>
        </div>
      </div>
      <div className="flex flex-row gap-2 mb-2">
        <div className="flex flex-col items-center">
          <span className="text-[14px] text-[#FFFFFF50]">TVL</span>
          <span className="font-bold text-[16px] text-white">{token.TVL}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[14px] text-[#FFFFFF50]">Holders</span>
          <span className="font-bold text-[16px] text-white">
            {token.Holders}
          </span>
        </div>
      </div>
      {token.isGraduated && (
        <div className="mt-2">
          <span className="rounded-full px-3 py-1 bg-purple-600 text-white text-xs font-bold">
            Graduated
          </span>
        </div>
      )}
      {token.website && (
        <Link
          href={token.website}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3"
        >
          <button className="rounded-full px-4 py-2 bg-[#333] hover:bg-[#444] text-white text-sm transition-colors">
            Visit Website
          </button>
        </Link>
      )}
    </div>
  );
};

export default Card;
