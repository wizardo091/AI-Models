"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { createPortal } from "react-dom";
import BetaLabel from "../beta-release";
import { CustomButton } from "../CustomButton";
import NewModel from "../Popup/CreateNewModelPopup";
import { HowWorksPopup } from "../Popup/HowWorksPopup";
import SearchPopup from "../Popup/SearchPopup";
import PrimaryButton from "../PrimaryButton";
import { Input } from "./input";

export default function Navbar() {
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const handleMouseEnter = (NavTitle: string) => setHoveredNav(NavTitle);
  const handleMouseLeave = () => setHoveredNav(null);
  const ListItem = React.forwardRef<
    React.ElementRef<"a">,
    React.ComponentPropsWithoutRef<"a">
  >(({ className, title, ...props }, ref) => {
    return (
      <li>
        <NavigationMenuLink asChild>
          <ConnectButton showBalance={false} />
        </NavigationMenuLink>
      </li>
    );
  });
  ListItem.displayName = "ListItem";
  const [isOpen, setIsOpen] = useState(false);
  const [isOpenNewModel, setIsOpenNewModel] = useState(false);
  const [isHowWorksOpen, setIsHowWorksOpen] = useState(false);
  const router = useRouter();

  const handleOpenHowWorksFromNewModel = () => {
    setIsOpenNewModel(false);
    setTimeout(() => setIsHowWorksOpen(true), 200);
  };

  return (
    <nav className={"fixed inset-x-0 top-0 z-50 shadow-sm text-white"}>
      <div className="w-full px-4 md:px-6 lg:px-8 py-2">
        <div
          className="flex justify-between items-center rounded-tl-[8px] rounded-tr-[8px] py-[15px] px-[10px] backdrop-blur-[12px] bg-[#151515] border-opacity-20 border-[2px] border-t-[3px] border-[#FFF]"
          style={{ zIndex: 10, position: "relative" }}
        >
          <div className="flex items-center min-w-[200px]">
            <div
              onClick={() => {
                router.push("/");
              }}
              className={`flex h-[35px] cursor-pointer flex-row items-center gap-3 md:h-[46px] lg:h-[46px] text-[14px] md:text-[18px] font-bold justify-start rounded-[8px]`}
            >
              <img src="/modelz.svg" className="w-auto h-[50px]" />
            </div>
          </div>
          {/* Desktop Search Bar */}
          <div className="absolute left-1/2 transform -translate-x-1/2 w-full max-w-[600px] px-4 hidden md:block lg:block">
            <div
              className="p-[10px] rounded-[8px] flex flex-row justify-center items-center bg-[#000] border-[#fff] border-opacity-20 border-[3px] w-full"
              onClick={() => {
                setIsOpen(true);
              }}
            >
              <div className="bg-transparent mr-4">
                <img src="/search.svg" />
              </div>
              <Input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search..."
                className="flex-1 p-0 placeholder:text-[#FFFFFF] border-none bg-transparent"
              />
              <div className="border-[#fff] rounded-[8px] text-[#ffffff35] font-bold border-opacity-20 border-[3px] p-1 px-3">
                /
              </div>
            </div>
          </div>

          <div className="flex flex-row justify-end items-center">
            {/* Desktop Menu */}
            <div className="hidden md:flex lg:flex items-center md:gap-1 lg:gap-4 gap-2">
              <PrimaryButton
                className=""
                name="Developers"
                onClick={() => router.push("/developers")}
              />
              <PrimaryButton
                className=""
                name="Portfolio"
                onClick={() => router.push("/portfolio")}
              />
              <PrimaryButton
                className=""
                name="Create New Model"
                onClick={() => setIsOpenNewModel(true)}
              />
              <NavigationMenu className="flex">
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger>
                      <div
                        className={hoveredNav === "dropdown" ? `` : ``}
                        onMouseEnter={() => handleMouseEnter("dropdown")}
                        onMouseLeave={handleMouseLeave}
                      >
                        <CustomButton />
                      </div>
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul
                        className="grid gap-3 p-4  bg-[#000] border-opacity-20 border border-[#FFF]"
                        onMouseEnter={() => handleMouseEnter("dropdown")}
                        onMouseLeave={handleMouseLeave}
                      >
                        <li className="row-span-3 ">
                          <NavigationMenuLink asChild>
                            <CustomButton />
                          </NavigationMenuLink>
                        </li>
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            {/* Mobile Dropdown Nav */}
            <NavigationMenu className="flex md:hidden lg:hidden">
              {/* Mobile Search Button */}
              <div
                className="p-3 mr-4 rounded-[8px] bg-[#000] border-[#fff] border-opacity-20 border-[3px]"
                onClick={() => {
                  setIsOpen(true);
                }}
              >
                <img src="/search.svg" className="w-6 h-6" />
              </div>
              <NavigationMenuList>
                <NavigationMenuItem>
                  {/* Dropdown Button */}
                  <NavigationMenuTrigger>
                    <div
                      className={
                        hoveredNav === "dropdown"
                          ? `bg-custom-gradient rounded-[8px] cursor-pointer p-[2px]`
                          : `rounded-[8px] border-[#FFFFFF33] border-[1px] p-[2px]`
                      }
                      onMouseEnter={() => handleMouseEnter("dropdown")}
                      onMouseLeave={handleMouseLeave}
                    >
                      <div className="flex px-2 h-[46px] w-[46px] items-center justify-center bg-[#000] rounded-[8px]">
                        <img src="/down-arrow-white.svg" />
                      </div>
                    </div>
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul
                      className="grid gap-3 p-4 bg-[#000] border-opacity-20 border border-[#FFF]"
                      onMouseEnter={() => handleMouseEnter("dropdown")}
                      onMouseLeave={handleMouseLeave}
                    >
                      {/* Create New Model Button */}
                      <li className="row-span-3 ">
                        <NavigationMenuLink asChild>
                          <PrimaryButton
                            className="w-fit"
                            name="Create New Model"
                            onClick={() => setIsOpenNewModel(true)}
                          />
                        </NavigationMenuLink>
                      </li>
                      {/* Connect Button */}
                      <li className="row-span-3 ">
                        <NavigationMenuLink asChild>
                          <CustomButton />
                        </NavigationMenuLink>
                      </li>
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </div>
        </div>
        <BetaLabel />
      </div>

      <SearchPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
      <NewModel
        isOpen={isOpenNewModel}
        onClose={() => {
          setIsOpenNewModel(false);
          setIsHowWorksOpen(false);
        }}
        isHowWorksOpen={isHowWorksOpen}
        setIsHowWorksOpen={setIsHowWorksOpen}
        onOpenHowWorks={handleOpenHowWorksFromNewModel}
      />
      {isHowWorksOpen &&
        typeof window !== "undefined" &&
        createPortal(
          <HowWorksPopup
            isOpen={isHowWorksOpen}
            onClose={() => setIsHowWorksOpen(false)}
            router={router}
          />,
          document.body
        )}
    </nav>
  );
}
