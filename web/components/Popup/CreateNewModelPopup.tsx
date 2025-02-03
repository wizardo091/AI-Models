"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import BuyTokenPopup from "./BuyTokenPopup";

const formSchema = z.object({
  profilePhoto: z.string(),
  modelName: z.string(),
  ticker: z.string(),
  modelType: z.string(),
  huggingFaceLink: z.string(),
  description: z.string(),
});

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateNewModelPopup: React.FC<HowWorksPopupProps> = ({
  isOpen,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isBuyTokenOpen, setIsBuyTokenOpen] = useState(false);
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
    <div className="flex justify-between h-[104px] w-[495px] items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
      <div className="flex items-center gap-2">
        <img
          src="./Deepseek.png"
          alt={project}
          className="w-[64px] h-[64px] rounded-full"
        />
        <div className="flex flex-col">
          <p className="text-[21px] font-bold font-Ubuntu">{project}</p>
          <div className="text-[21px] text-[#fff] font-bold font-Ubuntu">
            {value}
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <p className="text-[14px] font-bold font-Ubuntu">{project}</p>
        <div className="text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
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
    <div className="flex items-center gap-2">
      <img
        src="./Deepseek.png"
        alt={project}
        className="w-[36px] h-[36px] rounded-full"
      />
      <div className="flex flex-col">
        <p className="text-[14px] font-bold font-Ubuntu">{project}</p>
        <div className="text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
          {change}
        </div>
      </div>
    </div>
  );

  const ModelForm = () => {
    const form = useForm<z.infer<typeof formSchema>>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        profilePhoto: "",
        modelName: "",
        ticker: "",
        modelType: "",
        huggingFaceLink: "",
        description: "",
      },
    });

    function onSubmit(data: z.infer<typeof formSchema>) {}

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className=" space-y-6">
          <FormField
            control={form.control}
            name="profilePhoto"
            render={({ field }) => (
              <FormItem>
                <FormLabel>AI Model Profile Photo *</FormLabel>
                <FormControl>
                  <Input
                    type="file"
                    accept="image/*"
                    className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="modelName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>AI Model Name *</FormLabel>
                  <FormControl>
                    <Input
                      className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                      placeholder="Enter model name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ticker"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ticker *</FormLabel>
                  <FormControl>
                    <Input
                      className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                      placeholder="Enter ticker symbol"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="modelType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>AI Model Type *</FormLabel>
                  <FormControl>
                    <Input
                      className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                      placeholder="Enter model type"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="huggingFaceLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hugging Face Profile Link *</FormLabel>
                  <FormControl>
                    <Input
                      className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                      placeholder="Enter Hugging Face profile URL"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>AI Model Description *</FormLabel>
                <FormControl>
                  <textarea
                    className="min-h-[120px] w-full bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                    placeholder="Enter model description"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative mx-4 md:mx-6"
      >
        <div className="flex items-center justify-between gap-2 border-opacity-20 p-2 md:p-4 border-b border-[#FFF] text-[21px] font-bold font-Ubuntu">
          Create New AI Model Token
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

        <div className="flex flex-col p-3 md:p-6">
          <div className="p-3 md:p-4 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="p-3 md:p-4 flex justify-between w-full items-center flex-row overflow-y-auto">
              <div className="flex flex-row gap-2">
                <PrimaryButton name="Model Details" />
              </div>
              <div className="flex flex-row gap-2">
                Base Network
                <img src="/base-logo.svg" alt="power" className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="gap-3 min-h-[40vh] w-full p-4 md:p-6 mb-10 justify-center bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px]">
            <ModelForm />
          </div>
          <PrimaryButton
            name="Create AI Model Token"
            onClick={() => setIsBuyTokenOpen(true)}
          />
          <BuyTokenPopup
            isOpen={isBuyTokenOpen}
            onClose={() => setIsBuyTokenOpen(false)}
          />
        </div>
      </div>
    </div>
  );
};

export default CreateNewModelPopup;
