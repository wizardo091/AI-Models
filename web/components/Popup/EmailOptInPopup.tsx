"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";

interface EmailOptInPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const EmailOptInPopup: React.FC<EmailOptInPopupProps> = ({
  isOpen,
  onClose,
}) => {
  const [email, setEmail] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Validate email format
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setIsValid(emailRegex.test(email));
  }, [email]);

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
      // Prevent body scrolling when popup is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      // Restore body scrolling when popup is closed
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose]);

  const handleSubmit = async () => {
    if (isValid) {
      try {
        setIsSubmitting(true);
        setMessage(null);

        // Call our backend API endpoint instead of directly calling ActiveCampaign
        const response = await fetch("/api/email-subscribe", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          // Show success message
          setMessage({ text: "Thank you for subscribing!", type: "success" });

          // Save email to localStorage to remember user has opted in
          localStorage.setItem("emailOptIn", email);

          // Close popup after a delay to show the success message
          setTimeout(() => {
            onClose();
          }, 2000);
        } else {
          // Show error message
          setMessage({
            text: data.error || "Failed to subscribe. Please try again.",
            type: "error",
          });
        }
      } catch (error) {
        console.error("Error submitting email:", error);
        setMessage({
          text: "An unexpected error occurred. Please try again.",
          type: "error",
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-md flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[500px] pt-1 backdrop-blur-lg relative max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 z-10 bg-[#0B0B0B] flex items-center justify-between gap-2 border-opacity-20 p-2 border-b border-[#FFF] text-[16px] sm:text-[21px] font-bold font-Ubuntu">
          Opt-in for Airdrops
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

        <div className="p-4 sm:p-6">
          <div className="text-[14px] sm:text-[18px] font-Ubuntu text-center mb-6">
            Enter your email to receive updates about future airdrops and
            opportunities
          </div>

          {message && (
            <div
              className={`mb-4 p-3 rounded-md text-sm ${
                message.type === "success"
                  ? "bg-green-900 text-green-200"
                  : "bg-red-900 text-red-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="mb-6">
            <Input
              placeholder="youremail@example.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-[#151515] border border-[#FFF] border-opacity-20 p-3 sm:p-4 rounded-md w-full"
              disabled={isSubmitting}
            />
          </div>

          <div className="text-[12px] text-gray-400 mb-6 text-center">
            By submitting your email, you agree to our{" "}
            <a href="/privacy" className="underline">
              Privacy Policy
            </a>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <SecondaryButton
              name="Maybe Later"
              onClick={onClose}
              className="w-full sm:w-auto"
              buttonDisabled={isSubmitting}
            />
            <PrimaryButton
              name={isSubmitting ? "Submitting..." : "Submit"}
              onClick={handleSubmit}
              disabled={!isValid || isSubmitting}
              className={`w-full sm:w-auto ${!isValid || isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Wrapper component that handles when to show the popup
const EmailOptInPopupManager = () => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Check if user has already opted in
    const emailOptIn = localStorage.getItem("emailOptIn");

    // If no email is saved, show the popup
    if (!emailOptIn) {
      setShowPopup(true);
    }
  }, []);

  const handleClose = () => {
    setShowPopup(false);
  };

  return <EmailOptInPopup isOpen={showPopup} onClose={handleClose} />;
};

export { EmailOptInPopupManager as default, EmailOptInPopup };
