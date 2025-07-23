import Link from "next/link";
import React from "react";

const DeveloperBox = ({ modelData, tokenAddress }: any) => {
  return (
    <div
      className={`flex flex-col w-full p-5 md:p-[30px] gap-3 justify-between items-center
        bg-white/5 border-[3px] border-[#484848] rounded-lg backdrop-blur-md`}
    >
      <span className="text-[#FFFFFF] font-bold text-base md:text-lg lg:text-xl text-center w-full block">
        Developer
      </span>
      <div
        className={`flex flex-col  w-full md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-2 bg-[#151515] p-4 rounded-lg border-[3px] border-[#484848]`}
      >
        <div className="flex flex-row items-center justify-start gap-2">
          <img
            src={modelData.authorData.avatarUrl}
            className="w-8 h-8 md:w-10 md:h-10 rounded-full"
            alt={modelData.author}
          />
          <div className="flex flex-col items-start justify-center">
            <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-base md:text-lg">
              {modelData.author}
            </div>
            <span className="text-[#FFFFFF50] text-xs md:text-sm">
              {modelData.authorData.fullname}
            </span>
          </div>
        </div>
        <div className="flex flex-row flex-wrap w-full items-center justify-start gap-2 mt-3 md:mt-4">
          <a
            href={`https://basescan.org/address/${tokenAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-1 md:p-2 hover:bg-white/10"
          >
            BaseScan
          </a>
          <Link
            href={`/developers/${modelData.author}`}
            rel="noopener noreferrer"
            className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-1 md:p-2 hover:bg-white/10"
          >
            Developer
          </Link>
          <a
            href={`https://huggingface.co/${modelData.author}`}
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-50 hover:opacity-100 transition-opacity"
          >
            <img
              src="/huggingface.svg"
              alt="Hugging Face"
              className="w-4 h-4 md:w-5 md:h-5"
            />
          </a>
        </div>
      </div>
    </div>
  );
};

export default DeveloperBox;
