"use client";

import { Input } from "@/components/ui/input";
import { ENVS } from "@/configuration";
import { useState } from "react";
import { GradientButton } from "../ui/button";
import BuyTokenPopup from "./BuyTokenPopup";
import Popup from "./Popup";
import Link from "next/link";

interface CreateNewModelPopupProps {
  isOpen: boolean;
  onClose: () => void;
  setIsHowWorksOpen: (open: boolean) => void;
  onOpenHowWorks: () => void;
}

const normalizeHuggingFaceLink = (input: string): string | null => {
  const trimmed = input.trim();
  if (/^https?:\/\//.test(trimmed)) return trimmed; // already a URL
  if (trimmed.startsWith("/")) return `https://huggingface.co${trimmed}`;
  if (/^[^\/]+\/[^\/]+$/.test(trimmed))
    return `https://huggingface.co/${trimmed}`;
  return null;
};

const extractModelPath = (link: string): string | null => {
  try {
    const url = new URL(link);
    const parts = url.pathname.replace(/^\/+|\/+$/g, "").split("/");
    return parts.length === 2 ? `${parts[0]}/${parts[1]}` : null;
  } catch {
    return null;
  }
};

const CreateNewModelPopup = ({
  isOpen,
  onClose,
  setIsHowWorksOpen,
}: CreateNewModelPopupProps): JSX.Element | null => {
  const [isBuyTokenOpen, setIsBuyTokenOpen] = useState(false);
  const [displayModelDetails, setDisplayModelDetails] = useState(false);
  const [existingModelLink, setExistingModelLink] = useState("");
  const [modelStatus, setModelStatus] = useState<
    "available" | "taken" | "error" | "loading" | null
  >(null);

  const [formData, setFormData] = useState({
    profilePhoto: "",
    modelName: "",
    ticker: "",
    modelType: "",
    huggingFaceLink: "",
    description: "",
  });

  const [errors, setErrors] = useState({
    profilePhoto: "",
    modelName: "",
    ticker: "",
    modelType: "",
    huggingFaceLink: "",
    description: "",
  });

  function clearErrors() {
    setErrors({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    });
    setModelStatus(null);
  }

  function clearForm() {
    setFormData({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    });
    clearErrors();
    setExistingModelLink("");
  }

  const handleInputChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));

    if (name !== "huggingFaceLink") return;

    const normalized = normalizeHuggingFaceLink(value);

    if (!normalized) {
      setErrors((prev) => ({
        ...prev,
        huggingFaceLink: "Please enter valid hugging face link",
      }));
      setDisplayModelDetails(false);
      setModelStatus("error");
      return;
    }

    setFormData((prev) => ({ ...prev, huggingFaceLink: normalized }));
    fetchModelData(normalized);
  };

  const fetchModelData = async (normalizedLink: string) => {
    // Reset state
    clearErrors();
    setDisplayModelDetails(false);
    setModelStatus("loading");

    const modelId = extractModelPath(normalizedLink);
    if (!modelId) {
      setErrors((prev) => ({
        ...prev,
        huggingFaceLink: "Please enter valid hugging face link",
      }));
      setModelStatus("error");
      return;
    }

    try {
      // 1. Check if token exists
      const tokensResponse = await fetch(`${ENVS.API_URL}/tokens`);
      if (tokensResponse.ok) {
        const tokens = (await tokensResponse.json()).value || [];
        const normalizedInput = normalizedLink.toLowerCase().replace(/\/$/, "");

        const existing = tokens.find(
          (token: any) =>
            token.website?.toLowerCase().replace(/\/$/, "") === normalizedInput
        );

        if (existing) {
          setErrors((prev) => ({
            ...prev,
            huggingFaceLink: "A token for this model already exists.",
          }));
          setModelStatus("taken");
          setExistingModelLink(`${window.location.origin}/${modelId}`);
          return;
        }
      }
    } catch (err) {
      console.error("Error checking existing tokens", err);
    }

    // 2. Fetch model metadata
    try {
      const res = await fetch(
        `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
      );
      if (!res.ok) throw new Error("Failed to fetch");

      const data = await res.json();
      if (!data.model) throw new Error("Invalid model data");

      const { avatarUrl } = data.model.authorData;
      const name = data.model.id.split("/")[1];
      const type = data.model.pipeline_tag || "Undefined";
      setFormData((prev) => ({
        ...prev,
        profilePhoto: avatarUrl,
        modelName: name,
        ticker: `$${name}`,
        modelType: type,
      }));
      setDisplayModelDetails(true);
      setModelStatus("available");
    } catch (err) {
      console.error("Failed to fetch model metadata", err);
      setErrors((prev) => ({
        ...prev,
        huggingFaceLink: "Please enter valid hugging face link",
      }));
      setModelStatus("error");
    }
  };

  const validateForm = () => {
    const newErrors = {
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    };

    let isValid = true;

    if (!formData.profilePhoto) {
      newErrors.profilePhoto = "Profile photo is required";
      isValid = false;
    }
    if (!formData.modelName) {
      newErrors.modelName = "Model name is required";
      isValid = false;
    }
    // if (!formData.ticker) {
    //   newErrors.ticker = "Ticker is required";
    //   isValid = false;
    // }
    if (!formData.modelType) {
      newErrors.modelType = "Model type is required";
      isValid = false;
    }
    if (!formData.huggingFaceLink) {
      newErrors.huggingFaceLink = "Hugging Face link is required";
      isValid = false;
    }
    if (!formData.description) {
      newErrors.description = "Description is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };
  const validateTicker = () => {
    const newErrors = {
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    };

    let isValid = true;

    if (!formData.ticker) {
      newErrors.ticker = "Ticker is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleTickerSubmit = () => {
    if (validateForm() && validateTicker()) {
      setIsBuyTokenOpen(true);
    }
  };

  if (!isOpen) return null;

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title={<>Create New AI Model Token</>}
    >
      <div className="flex flex-col p-4 gap-4">
        {/* Hugging Face Model Link */}
        <div className="flex flex-col gap-2 justify-center items-center text-xl font-bold">
          <p>
            Hugging Face Profile Link <span className="text-red-500">*</span>
          </p>
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Enter Hugging Face profile URL"
              onChange={(e) =>
                handleInputChange("huggingFaceLink", e.target.value)
              }
              value={formData.huggingFaceLink}
              className="w-full rounded-md px-3 pr-10 py-2 text-lg bg-[#1A1A1A] font-normal border border-white border-opacity-20 placeholder:text-[#ffffff75] focus-visible:outline-none focus-visible:ring-0"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm flex items-center gap-1">
              {modelStatus === "loading" && (
                <div className="text-gray-400 animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              )}
              {modelStatus === "available" && (
                <div className="text-green-500 flex items-center gap-2">
                  <div>Model Available</div>
                  <div className="bg-green-500 h-4 w-4 rounded-full text-[12px] font-bold text-[#1A1A1A] flex items-center justify-center leading-none">
                    ✓
                  </div>
                </div>
              )}
              {modelStatus === "taken" && (
                <Link href={existingModelLink} target="_blank">
                  <div className="text-red-500 flex items-center gap-2">
                    <div className="underline font-normal">Model Taken</div>
                    <div className="bg-red-500 h-4 w-4 rounded-full text-[12px] font-bold text-[#1A1A1A] flex items-center justify-center leading-none">
                      X
                    </div>
                  </div>
                </Link>
              )}
            </div>
          </div>
          <a
            href="https://huggingface.co/models"
            target="_blank"
            rel="noopener noreferrer"
            className="underline opacity-50 text-lg"
          >
            Find Hugging Face Models
          </a>
        </div>

        {/* Model Details */}
        <p className="font-bold text-xl text-center mt-2 -mb-2">
          Hugging Face Details
        </p>
        <div className="flex flex-col p-6 mb-10 justify-center border-opacity-20 border border-white rounded-md font-bold text-lg">
          <div className="flex flex-row justify-center gap-3 items-center">
            <img
              src={formData.profilePhoto || "/Deepseek.png"}
              alt="Model Avatar"
              className="w-24 h-24 rounded-full"
            />
            <div className="flex flex-col">
              <div className="text-3xl">{formData.modelName || "DeepSeek"}</div>
              <div className="text-lg font-normal">
                {formData.ticker || "$DEEP"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-1">AI Model Name</div>
              <Input
                value={formData.modelName || "DeepSeek"}
                contentEditable={false}
                readOnly
                bordered
              />
            </div>
            <div>
              <div className="mb-1">AI Model Type</div>
              <Input
                value={formData.modelType || "Text Generation"}
                contentEditable={false}
                readOnly
                bordered
              />
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1">
              AI Model Description <span className="text-red-500">*</span>
              {errors.description && (
                <span className="text-red-500 ml-2 font-normal">
                  {errors.description}
                </span>
              )}
            </div>
            <textarea
              placeholder="This is a short bio that will be shown on your model page."
              className={`w-full px-3 py-2 font-normal bg-[#1A1A1A] border border-white border-opacity-20 rounded-md
                focus-visible:outline-none focus-visible:ring-0`}
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
            />
          </div>
        </div>

        {/* Buttons */}
        <div className=" w-full flex gap-6 items-center justify-center">
          <GradientButton
            name="Discard"
            onClick={() => {
              clearForm();
            }}
            width="w-full"
          />
          <GradientButton
            name="Continue"
            onClick={handleTickerSubmit}
            isActive={true}
            disabled={!displayModelDetails}
            width="w-full"
          />
        </div>

        <BuyTokenPopup
          isOpen={isBuyTokenOpen}
          onClose={() => setIsBuyTokenOpen(false)}
          modelData={formData}
          onSuccess={() => {
            setIsBuyTokenOpen(false);
            setIsHowWorksOpen(false);
            onClose();
          }}
        />
      </div>
    </Popup>
  );
};

export default CreateNewModelPopup;
