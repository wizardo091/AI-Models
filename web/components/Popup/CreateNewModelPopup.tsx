"use client";

import { Input } from "@/components/ui/input";
import { ENVS } from "@/configuration";
import { useEffect, useRef, useState } from "react";
import { GradientButton } from "../ui/button";
import BuyTokenPopup from "./BuyTokenPopup";

interface CreateNewModelPopupProps {
  isOpen: boolean;
  onClose: () => void;
  isHowWorksOpen: boolean;
  setIsHowWorksOpen: (open: boolean) => void;
  onOpenHowWorks: () => void;
}

const CreateNewModelPopup = ({
  isOpen,
  onClose,
  isHowWorksOpen,
  setIsHowWorksOpen,
  onOpenHowWorks,
}: CreateNewModelPopupProps): JSX.Element | null => {
  const [isBuyTokenOpen, setIsBuyTokenOpen] = useState(false);
  const [isTickerOpen, setIsTickerOpen] = useState(false);
  const [openHuggingFaceDetails, setOpenHuggingFaceDetails] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const [existingModelLink, setExistingModelLink] = useState("");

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
    setIsTickerOpen(false);
    setFormData({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    });
    setErrors({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    });
    setExistingModelLink("");
  }
  const handleInputChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear the error message when the user starts typing
    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));

    // Normalize HuggingFace input to always be a full URL for downstream logic
    let normalizedValue = value.trim();
    if (name === "huggingFaceLink") {
      // Accept full URL, /user/model, or user/model
      if (/^https?:\/\//.test(normalizedValue)) {
        // already a URL
      } else if (normalizedValue.startsWith("/")) {
        normalizedValue = `https://huggingface.co${normalizedValue}`;
      } else if (/^[^\/]+\/.+/.test(normalizedValue)) {
        normalizedValue = `https://huggingface.co/${normalizedValue}`;
      }
      setFormData((prev) => ({
        ...prev,
        huggingFaceLink: normalizedValue,
      }));
      if (normalizedValue.includes("huggingface.co")) {
        fetchModelData(normalizedValue);
      } else {
        setErrors((prev) => ({
          ...prev,
          huggingFaceLink: "Please enter valid hugging face link",
        }));
        setOpenHuggingFaceDetails(false);
      }
      return;
    }
  };

  const fetchModelData = async (huggingFaceLink: string) => {
    setErrors({
      profilePhoto: "",
      modelName: "",
      ticker: "",
      modelType: "",
      huggingFaceLink: "",
      description: "",
    });
    setOpenHuggingFaceDetails(false);
    // Accept both full URL and /user/model or user/model
    let modelId = "";
    let match = huggingFaceLink.match(/huggingface\.co\/(.+)/);
    if (match && match[1]) {
      modelId = match[1];
    } else {
      // Try if it's just /user/model or user/model
      match = huggingFaceLink.match(/([^\/?#]+)$/);
      if (match && match[1]) {
        modelId = match[1];
      }
    }
    if (!modelId) return;

    try {
      // First, check if this model already exists in the token list
      const tokensResponse = await fetch(`${ENVS.API_URL}/tokens`);
      if (tokensResponse.ok) {
        const tokensData = await tokensResponse.json();
        const tokens = tokensData.value || tokensData;

        if (Array.isArray(tokens)) {
          // Check if any existing token has the same Hugging Face link
          const existingToken = tokens.find((token: any) => {
            // Normalize both URLs for comparison
            const existingUrl = token.website?.toLowerCase().replace(/\/$/, "");
            const newUrl = huggingFaceLink.toLowerCase().replace(/\/$/, "");
            return existingUrl === newUrl;
          });

          if (existingToken) {
            // Extract developer and model from the HuggingFace link
            let devAndModel = "";
            // Accept both full URL and /user/model or user/model
            let pathMatch = huggingFaceLink.match(
              /huggingface\.co\/([^\/?#]+)/
            );
            if (!pathMatch) {
              // Try if it's just /user/model or user/model
              pathMatch = huggingFaceLink.match(/([^\/?#]+)$/);
            }
            if (pathMatch && pathMatch[1]) {
              devAndModel = pathMatch[1];
            }
            setErrors((prev) => ({
              ...prev,
              huggingFaceLink:
                "A token for this model already exists. Please choose a different model.",
            }));
            setExistingModelLink(
              devAndModel
                ? `https://models.alpacanetwork.ai/${devAndModel}`
                : ""
            );
            return;
          }
        }
      }

      // If no duplicate found, proceed with fetching model data
      const response = await fetch(
        `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
      );
      if (!response.ok) {
        console.error("Failed to fetch model data");
        return;
      }

      const data = await response.json();
      if (data.model) {
        // console.log(data.model);
        setFormData((prev) => ({
          ...prev,
          profilePhoto: data.model.authorData.avatarUrl,
        }));
        let ModelName = data.model.id.split("/")[1];

        setFormData((prev) => ({
          ...prev,
          modelName: ModelName,
          ticker: `$${ModelName}`,
        }));
        setFormData((prev) => ({
          ...prev,
          modelType: data.model.pipeline_tag || "Undefined",
        }));
        setOpenHuggingFaceDetails(true);
      } else {
        setErrors((prev) => ({
          ...prev,
          huggingFaceLink: "Please enter valid hugging face link",
        }));
      }
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        huggingFaceLink: "Please enter valid hugging face link",
      }));
      console.error("Error fetching model data:", error);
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

  const handleSubmit = () => {
    if (validateForm()) {
      // console.log(formData);
      setIsTickerOpen(true);
    }
  };
  const handleTickerSubmit = () => {
    if (validateTicker()) {
      console.log(formData);
      setIsBuyTokenOpen(true);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        clearErrors();
        setIsHowWorksOpen(false);
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, setIsHowWorksOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center pt-10 z-50">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative mx-4 md:mx-6"
      >
        <div className="flex items-center justify-between gap-2 border-opacity-20 p-2 md:p-3 border-b border-[#FFF] text-[21px] font-bold font-Ubuntu">
          Create New AI Model Token
          <button
            onClick={() => {
              clearErrors();
              setIsHowWorksOpen(false);
              onClose();
            }}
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

        <div className="flex flex-col p-3 md:p-4">
          <div className="p-3 md:p-3 lg:p-0 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="p-3 md:p-3 lg:p-0 mb-3 flex justify-between w-full items-center flex-row overflow-y-auto">
              <div className="flex flex-row gap-2">
                {!isTickerOpen && (
                  <div className="flex flex-row items-center gap-3">
                    <GradientButton
                      name="Model Details"
                      onClick={() => setIsTickerOpen(false)}
                      variant="primary"
                    />
                    <GradientButton name="Ticker" variant="secondary" />
                  </div>
                )}
                {isTickerOpen && (
                  <div className="flex flex-row items-center gap-3">
                    <GradientButton
                      name="Model Details"
                      onClick={() => setIsTickerOpen(false)}
                      variant="primary"
                    />
                    <GradientButton
                      name="Ticker"
                      onClick={() => setIsTickerOpen(true)}
                      variant="secondary"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-row gap-2">
                <GradientButton
                  name="Learn How It Works"
                  onClick={onOpenHowWorks}
                />
              </div>
            </div>
          </div>
          {isTickerOpen && (
            <div>
              <div className="mb-10">
                <div className="flex flex-row justify-center items-center ">
                  Token Ticker *
                </div>
                <Input
                  placeholder="$DEEP"
                  disabled={true}
                  onChange={(e) => handleInputChange("ticker", e.target.value)}
                  value={formData.ticker}
                  className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF] placeholder:font-normal"
                />
                {errors.ticker && (
                  <div className="text-red-500">{errors.ticker}</div>
                )}
              </div>
              <p className="items-center text-center">
                Disclaimer: Avoid using third-party token lockers during the
                bonding stage, as it may lead to token loss.
              </p>
              <div className="grid mt-10">
                <GradientButton
                  name="Create AI Model Token"
                  onClick={handleTickerSubmit}
                />
              </div>
            </div>
          )}
          {!isTickerOpen && (
            <div>
              <div className="mb-10">
                <div className="flex flex-row justify-center items-center ">
                  Link to Huggingface Model (
                  <a
                    href="https://huggingface.co/models"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-blue-400 hover:text-blue-600"
                  >
                    Here
                  </a>
                  )
                </div>
                <Input
                  placeholder="Enter Hugging Face profile URL"
                  onChange={(e) =>
                    handleInputChange("huggingFaceLink", e.target.value)
                  }
                  value={formData.huggingFaceLink}
                  className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF] placeholder:font-normal"
                />
                {errors.huggingFaceLink && (
                  <div className="text-red-500">
                    {errors.huggingFaceLink}
                    {existingModelLink &&
                      errors.huggingFaceLink ===
                        "A token for this model already exists. Please choose a different model." && (
                        <span className="ml-2 font-semibold align-middle">
                          <a
                            href={existingModelLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 underline transition-colors duration-150"
                            style={{ textDecorationThickness: "1.5px" }}
                          >
                            View the existing model token here
                          </a>
                        </span>
                      )}
                  </div>
                )}
              </div>
              {openHuggingFaceDetails && (
                <div>
                  <div className="flex flex-row justify-center items-center ">
                    Hugging Face Details
                  </div>
                  <div className="flex flex-col min-h-[40vh] gap-4 w-full p-4 md:p-6 mb-10 justify-center bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px]">
                    <div className="flex flex-row justify-center gap-3 items-center">
                      {formData.profilePhoto && (
                        <img
                          src={formData.profilePhoto}
                          alt="Model Avatar"
                          className="w-20 h-20 rounded-full border border-white"
                        />
                      )}
                      <div className="text-[35px] font-bold">
                        {formData.modelName}
                      </div>
                      {errors.profilePhoto && (
                        <div className="text-red-500">
                          {errors.profilePhoto}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div>AI Model Name *</div>
                        {formData.modelName && (
                          <Input
                            placeholder="Enter model name"
                            // onChange={(e) =>
                            //   handleInputChange("modelName", e.target.value)
                            // }
                            contentEditable={false}
                            value={formData.modelName}
                            className="bg-[#0B0B0B] cursor-not-allowed border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF] placeholder:font-normal"
                          />
                        )}
                        {errors.modelName && (
                          <div className="text-red-500">{errors.modelName}</div>
                        )}
                      </div>
                      <div>
                        <div>AI Model Type *</div>
                        {formData.modelType && (
                          <Input
                            placeholder="Enter model type"
                            // onChange={(e) =>
                            //   handleInputChange("modelType", e.target.value)
                            // }
                            value={formData.modelType}
                            contentEditable={false}
                            className="bg-[#0B0B0B] cursor-not-allowed border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF] placeholder:font-normal"
                          />
                        )}
                        {errors.modelType && (
                          <div className="text-red-500">{errors.modelType}</div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div>AI Model Description *</div>
                      <textarea
                        placeholder="Enter model description"
                        onChange={(e) =>
                          handleInputChange("description", e.target.value)
                        }
                        value={formData.description}
                        className="min-h-[120px] w-full bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF] placeholder:font-normal"
                      />
                      {errors.description && (
                        <div className="text-red-500">{errors.description}</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <div className=" w-full flex gap-2 items-center justify-center">
                <div className="w-1/2">
                  <GradientButton
                    variant="secondary"
                    name="Discard"
                    onClick={() => {
                      clearErrors();
                      setIsHowWorksOpen(false);
                      onClose();
                    }}
                  />
                </div>
                <div className="w-1/2 grid">
                  <GradientButton
                    disabled={!!errors.huggingFaceLink}
                    name="Continue"
                    onClick={handleSubmit}
                  />
                </div>
              </div>
            </div>
          )}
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
      </div>
    </div>
  );
};

export default CreateNewModelPopup;
