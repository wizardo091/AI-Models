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
import React, { useEffect, useState } from "react";
import BetaLabel from "../beta-release";
import { ConnectWalletButton } from "../ConnectWalletButton";
import NewModel from "../Popup/CreateNewModelPopup";
import HowWorksPopup from "../Popup/HowWorksPopup";
import SearchPopup from "../Popup/SearchPopup";
import { GradientButton } from "./button";

export default function Navbar() {
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only open if not already open, and not typing in an input/textarea/select
      if (
        e.key === "/" &&
        !isOpen &&
        !isOpenNewModel &&
        !isHowWorksOpen &&
        !(
          document.activeElement &&
          (document.activeElement.tagName === "INPUT" ||
            document.activeElement.tagName === "TEXTAREA" ||
            document.activeElement.tagName === "SELECT" ||
            (document.activeElement as HTMLElement).isContentEditable)
        )
      ) {
        e.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isOpenNewModel, isHowWorksOpen]);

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
          {/* Logo */}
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

          {/* Desktop Menu */}
          <div className="hidden md:flex lg:flex gap-3 flex-row justify-end items-center">
            <button
              type="button"
              className={`bg-[#151515] border-[3px] border-white border-opacity-20 rounded-lg p-[1px] w-auto 
                flex flex-row items-center justify-center text-white text-opacity-50 hover:cursor-text`}
              onClick={() => {
                setIsOpen(true);
              }}
            >
              <img src="/search.svg" className="w-[18px] h-[18px] ml-3 mr-2" />
              <span className="pr-32 py-2 whitespace-nowrap text-xl rounded-lg bg-[#151515]">
                Search...
              </span>
              <span className="rounded-md text-[#ffffff50] font-bold border-white border-opacity-20 border-[3px] h-[36px] w-[36px] mr-2 flex items-center justify-center hover:cursor-pointer">
                /
              </span>
            </button>
            <GradientButton
              className=""
              name="Developers"
              onClick={() => router.push("/developers")}
            />
            <GradientButton
              className=""
              name="Portfolio"
              onClick={() => router.push("/portfolio")}
            />
            <GradientButton
              className=""
              name="Create New Model"
              isActive={true}
              onClick={() => setIsOpenNewModel(true)}
            />
            <GradientButton
              className="bg-[#0B0B0B]"
              name="Buy $PACA"
              onClick={() =>
                window.open(
                  "https://app.uniswap.org/explore/tokens/base/0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb",
                  "_blank"
                )
              }
              isActive={true}
            />
            <ConnectWalletButton />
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
                    className="grid gap-3 p-4 bg-[#151515] w-max text-white border-opacity-20 border border-white"
                    onMouseEnter={() => handleMouseEnter("dropdown")}
                    onMouseLeave={handleMouseLeave}
                  >
                    {/* Create New Model Button */}
                    <NavigationMenuLink asChild>
                      <GradientButton
                        className="bg-[#0B0B0B]"
                        name="Developers"
                        onClick={() => router.push("/developers")}
                      />
                    </NavigationMenuLink>
                    <NavigationMenuLink asChild>
                      <GradientButton
                        className="bg-[#0B0B0B]"
                        name="Portfolio"
                        onClick={() => router.push("/portfolio")}
                      />
                    </NavigationMenuLink>
                    <NavigationMenuLink asChild>
                      <GradientButton
                        className="bg-[#0B0B0B]"
                        name="Create New Model"
                        isActive={true}
                        onClick={() => setIsOpenNewModel(true)}
                      />
                    </NavigationMenuLink>
                    <NavigationMenuLink asChild>
                      <GradientButton
                        className="bg-[#0B0B0B]"
                        name="Buy $PACA"
                        onClick={() =>
                          window.open(
                            "https://app.uniswap.org/explore/tokens/base/0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb",
                            "_blank"
                          )
                        }
                        isActive={true}
                      />
                    </NavigationMenuLink>
                    <NavigationMenuLink asChild>
                      <ConnectWalletButton />
                    </NavigationMenuLink>
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        <BetaLabel />
      </div>

      <SearchPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
      <NewModel
        isOpen={isOpenNewModel}
        onClose={() => setIsOpenNewModel(false)}
        setIsHowWorksOpen={setIsHowWorksOpen}
        onOpenHowWorks={handleOpenHowWorksFromNewModel}
      />
      <HowWorksPopup
        isOpen={isHowWorksOpen}
        onClose={() => setIsHowWorksOpen(false)}
        router={router}
      />
    </nav>
  );
}
