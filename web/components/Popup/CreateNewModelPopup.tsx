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
  const [showSuccessNotice, setShowSuccessNotice] = useState(false);

  const [formData, setFormData] = useState({
    profilePhoto: "",
    modelName: "",
    ticker: "",
    modelType: "",
    huggingFaceLink: "",
  });
  const [modelId, setModelId] = useState("");

  const [errors, setErrors] = useState({
    profilePhoto: "",
    modelName: "",
    ticker: "",
    modelType: "",
    huggingFaceLink: "",
  });

  function clearErrors() {
    setErrors({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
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
        const tokens = (await tokensResponse.json()) || [];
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
      setModelId(data.model.id);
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
    if (!formData.modelType) {
      newErrors.modelType = "Model type is required";
      isValid = false;
    }
    if (!formData.huggingFaceLink) {
      newErrors.huggingFaceLink = "Hugging Face link is required";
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

  if (showSuccessNotice) {
    return (
      <Popup
        isOpen={showSuccessNotice}
        onClose={() => setShowSuccessNotice(false)}
        title="Model Created"
        className="w-max"
      >
        <div className="text-center p-8">
          <p className="font-bold text-2xl mb-2">
            Your AI Model Token is Almost Here!
          </p>
          <p className="text-xl mb-6">
            The creation process is underway...
            <br />
            In less than 10 minutes, your tokenized AI model will be live and
            tradable on the blockchain.
          </p>

          <p className="text-xl font-bold mb-4">
            Share it with your social media and let the world know about your
            model!
          </p>

          {/* Social Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-4">
            <a
              href={`https://x.com/intent/tweet?text=🚀 Just created my AI Model Token on @AlpacaNetworkAI! Check out tokenized AI model:&url=${window.location.origin}/${modelId}&hashtags=AI,Blockchain,Token,PacaModels`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-black hover:bg-gray-200 px-6 py-3 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 flex items-center justify-center gap-2"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Twitter
            </a>

            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(window.location.origin + "/" + modelId)}&text=${encodeURIComponent(`🚀 Just created my AI Model Token:   ${window.location.origin + "/" + modelId} on https://modelz.io! Check it out`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-black hover:bg-gray-200 px-6 py-3 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 flex items-center justify-center gap-2"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
              Telegram
            </a>

            <a
              href={`https://warpcast.com/~/compose?text=${encodeURIComponent(`🚀 Just created my AI Model Token: ${window.location.origin}/${modelId} on https://modelz.io \n`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-black hover:bg-gray-200 px-6 py-3 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 flex items-center justify-center gap-2"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 256 256"
                fill="currentColor"
              >
                <path d="M183.296 71.68H211.968L207.872 94.208H200.704V180.224L201.02 180.232C204.266 180.396 206.848 183.081 206.848 186.368V191.488L207.164 191.496C210.41 191.66 212.992 194.345 212.992 197.632V202.752H155.648V197.632C155.648 194.345 158.229 191.66 161.476 191.496L161.792 191.488V186.368C161.792 183.081 164.373 180.396 167.62 180.232L167.936 180.224V138.24C167.936 116.184 150.056 98.304 128 98.304C105.944 98.304 88.0638 116.184 88.0638 138.24V180.224L88.3798 180.232C91.6262 180.396 94.2078 183.081 94.2078 186.368V191.488L94.5238 191.496C97.7702 191.66 100.352 194.345 100.352 197.632V202.752H43.0078V197.632C43.0078 194.345 45.5894 191.66 48.8358 191.496L49.1518 191.488V186.368C49.1518 183.081 51.7334 180.396 54.9798 180.232L55.2958 180.224V94.208H48.1278L44.0318 71.68H72.7038V54.272H183.296V71.68Z" />
              </svg>
              Farcaster
            </a>
          </div>

          {/* Copy Link */}
          <div className="border-t border-white border-opacity-20 pt-4">
            <p className="text-sm mb-2">Or copy your model link:</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={`${window.location.origin}/${modelId}`}
                readOnly
                className="flex-1 bg-[#1A1A1A] border border-white border-opacity-20 rounded px-3 py-2 text-sm"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `${window.location.origin}/${modelId}`
                  );
                  alert("Link copied!");
                }}
                className="bg-white text-black hover:bg-gray-200 px-4 py-2 rounded transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </Popup>
    );
  }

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
              className="w-full rounded-md px-3 pr-36 py-2 truncate text-lg bg-[#1A1A1A] font-normal border border-white border-opacity-20 placeholder:text-[#ffffff75] focus-visible:outline-none focus-visible:ring-0"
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
            disabled={!displayModelDetails || modelStatus !== "available"}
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
            setShowSuccessNotice(true);
            onClose();
          }}
        />
      </div>
    </Popup>
  );
};

export default CreateNewModelPopup;
