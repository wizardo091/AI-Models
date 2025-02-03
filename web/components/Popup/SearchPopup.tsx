"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";

interface SearchPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchPopup: React.FC<SearchPopupProps> = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ProjectCard = ({
    project = "Deepseek",
    value = "$170.10m",
    change = "+30%",
  }) => (
    <div className="flex justify-between h-[94px] md:w-[367px] lg:w-[367px] w-full items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
      <div className="flex items-center gap-2">
        <img
          src="./Deepseek.png"
          alt={project}
          className="w-[48px] h-[48px] rounded-full"
        />
        <div className="flex flex-col">
          <p className="text-[18px] font-bold font-Ubuntu">{project}</p>
          <div className="text-[18px] text-[#fff] font-bold font-Ubuntu">
            {value}
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <p className="text-[18px] font-bold font-Ubuntu">{project}</p>
        <div className="text-[18px] text-[#6FCFB2] font-bold font-Ubuntu">
          {change}
        </div>
      </div>
      <div className="flex items-center">
        {[...Array(4)].map((_, i) => (
          <img
            key={i}
            src="./Deepseek.png"
            alt={project}
            className="w-5 h-5 rounded-full"
          />
        ))}
      </div>
    </div>
  );

  const BoostedProject = ({ project = "Deepseek", change = "+30%" }) => (
    <div className="flex items-center gap-2 max-w-full">
      <img
        src="./Deepseek.png"
        alt={project}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
      />
      <div className="flex flex-col">
        <p className="text-sm sm:text-base font-bold font-Ubuntu truncate">
          {project}
        </p>
        <div className="text-sm sm:text-base text-[#6FCFB2] font-bold font-Ubuntu">
          {change}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 p-3 z-50 ">
      <div
        ref={popupRef}
        className="bg-[#FFFFFF20] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative md:mx-4 mx-4"
      >
        <div className="flex items-center gap-2 border-opacity-20 px-2 border-b border-[#FFF]">
          <img src="/search.svg" alt="search" className="w-5 h-5" />
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="flex-1 bg-transparent placeholder:text-[#FFFFFF] border-none text-white"
            autoFocus
          />
          <button
            onClick={onClose}
            className="text-white hover:text-gray-300"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col">
          <div className="p-3 flex justify-between items-center flex-row bg-[#151515] overflow-y-auto md:px-6">
            <div className="flex flex-row gap-2">
              <PrimaryButton name="Incubated" />
              {["Incubation", "Trending", "Oldest", "Newest"].map((name) => (
                <SecondaryButton key={name} name={name} />
              ))}
            </div>
            <div className="flex flex-row gap-2">
              GET BOOSTED
              <img src="/power.svg" alt="power" className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-custom-gradient p-[1.5px] px-0">
            <div className="backdrop-blur-[42%] bg-cover pt-[1px] p-[1px] bg-[#151515]">
              <div className="flex flex-row gap-2">
                <div className="px-[30px] py-[15px] flex flex-row gap-2">
                  <img src="/power.svg" alt="power" className="w-5 h-5" />
                  BOOSTED
                </div>
                <div className="bg-custom-gradient p-[1px] px-0">
                  <div className="backdrop-blur-[42%] bg-cover pt-[1px] p-[1px] bg-[#151515]" />
                </div>
                <div className="flex flex-row gap-4 w-full items-center justify-evenly">
                  {[...Array(6)].map((_, i) => (
                    <BoostedProject key={i} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3 min-h-[40vh] p-2 md:p-6 justify-center">
            {[...Array(8)].map((_, i) => (
              <ProjectCard key={i} />
            ))}
          </div>
          <div className="flex items-center justify-center m-10">
            <PrimaryButton name="Load More" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPopup;
