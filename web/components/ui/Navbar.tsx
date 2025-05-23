import React, { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { HowWorksPopup } from "../Popup/HowWorksPopup";
import { createPortal } from "react-dom";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import StakeLabel from "@/components/stake-label";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";
import { Input } from "./input";
import { Button } from "./button";
import SearchPopup from "../Popup/SearchPopup";
import NewModel from "../Popup/CreateNewModelPopup";
import { CustomButton } from "../CustomButton";
import { useRouter } from "next/navigation";
import BetaLabel from "../beta-release";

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
      <div className="w-full px-4 py-2">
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
              <img src="/alpaca-icon.svg" className="w-auto h-[50px]" />
              ALPACA NETWORK
            </div>
          </div>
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
          <div className="md:hidden lg:hidden flex items-center justify-center">
            <div
              className="p-2 rounded-[8px] bg-[#000] border-[#fff] border-opacity-20 border-[3px]"
              onClick={() => {
                setIsOpen(true);
              }}
            >
              <img src="/search.svg" className="w-6 h-6" />
            </div>
          </div>
          <div className="flex md:flex lg:flex flex-row justify-end items-center min-w-[200px]">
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
              <NavigationMenu className="flex ">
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
            <NavigationMenu className="flex md:hidden lg:hidden">
              <NavigationMenuList>
                <NavigationMenuItem>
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
                      <li className="row-span-3 ">
                        <NavigationMenuLink asChild>
                          <PrimaryButton
                            className="w-fit"
                            name="Create New Model"
                            onClick={() => setIsOpenNewModel(true)}
                          />
                        </NavigationMenuLink>
                      </li>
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
      {isHowWorksOpen && typeof window !== 'undefined' && createPortal(
        <HowWorksPopup isOpen={isHowWorksOpen} onClose={() => setIsHowWorksOpen(false)} router={router} />, document.body
      )}
    </nav>
  );
}
