import React, { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";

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

export default function Navbar() {
  const [input, setInput] = useState("");

  const ListItem = React.forwardRef<
    React.ElementRef<"a">,
    React.ComponentPropsWithoutRef<"a">
  >(({ className, title, ...props }, ref) => {
    return (
      <li>
        <NavigationMenuLink asChild>
          <a
            ref={ref}
            className={cn("block select-none       ", className)}
            {...props}
          >
            <div className="w-[150px]  hover:bg-custom-gradient rounded-[8px] cursor-pointer   p-[2px]">
              <div className="text-white flex p-1   items-start justify-start bg-[#000] rounded-[8px]">
                {title}
              </div>
            </div>
          </a>
        </NavigationMenuLink>
      </li>
    );
  });
  ListItem.displayName = "ListItem";
  const [isOpen, setIsOpen] = useState(false);
  const [isOpenNewModel, setIsOpenNewModel] = useState(false);
  return (
    <nav className={"fixed inset-x-0 top-0 z-50     shadow-sm  text-white "}>
      <div className="w-full  px-4  py-2 ">
        <div
          className="flex    justify-between h-16 items-center  rounded-tl-[8px] rounded-tr-[8px] px-4 backdrop-blur-[12px] bg-[#FFFFFF20]  border-opacity-20	border border-[#FFF]"
          style={{ zIndex: 10, position: "relative" }}
        >
          <div className="md:w-1/3 lg:w-1/4 w-1/4">
            <div className={`    `}>
              <div className="flex h-[35px] flex-row items-center gap-3  md:h-[46px]  lg:h-[46px] text-[28px] md:text-[18px] font-bold  justify-start   rounded-[8px]">
                <img src="/alpaca-icon.svg" className="w-[36px]" />
                ALPACA NETWORK
              </div>
            </div>
          </div>
          <div
            className="md:w-1/5 px-4 lg:w-[350px] rounded-[8px] h-12  flex flex-row justify-center items-center bg-[#000] border-[#fff] border-opacity-20 border-[3px]"
            onClick={() => setIsOpen(true)}
          >
            <div className="    bg-transparent">
              <img src="/search.svg" />
            </div>
            <Input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search..."
              className="flex-1  placeholder:text-[#FFFFFF] border-none    p-4"
            />

            <div className=" border-[#fff]  rounded-[8px] text-[#ffffff35] font-bold border-opacity-20 border-[3px] p-1 px-2">
              /
            </div>
          </div>

          <div className="w-1/4 md:w-1/3 flex flex-row justify-end items-center">
            <div className="flex items-center md:gap-4 lg:gap-4 gap-2">
              <PrimaryButton
                className=""
                name="Create New Model"
                onClick={() => setIsOpenNewModel(true)}
              />
              <div className="flex items-center">
                <ConnectButton showBalance={false} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <SearchPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
      <NewModel
        isOpen={isOpenNewModel}
        onClose={() => setIsOpenNewModel(false)}
      />
    </nav>
  );
}
