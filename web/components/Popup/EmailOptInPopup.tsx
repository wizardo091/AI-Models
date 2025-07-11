"use client";

import React, { useEffect, useRef, useState } from "react";
import { GradientButton } from "../ui/button";
import { Input } from "../ui/input";
import Popup from "./Popup";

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
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // Validate email format
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setIsValid(emailRegex.test(email));
  }, [email]);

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

  const handleMaybeLater = () => {
    if (dontShowAgain) {
      localStorage.setItem("emailOptInHide", "true");
    }
    onClose();
  };

  return (
    <Popup
      isOpen={isOpen}
      onClose={() => {
        if (dontShowAgain) {
          localStorage.setItem("emailOptInHide", "true");
        }
        onClose();
      }}
      title={<p>Opt-in for Airdrops</p>}
      className="w-max"
    >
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
          <GradientButton
            name="Maybe Later"
            onClick={handleMaybeLater}
            className="w-full sm:w-auto"
            disabled={isSubmitting}
          />
          <GradientButton
            name={isSubmitting ? "Submitting..." : "Submit"}
            isActive={true}
            onClick={handleSubmit}
            disabled={!isValid || isSubmitting}
            className="w-full sm:w-auto"
          />
        </div>

        <div className="flex justify-center mt-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="dont-show-again"
              checked={dontShowAgain}
              onChange={() => setDontShowAgain((v) => !v)}
            />
            <label htmlFor="dont-show-again" className="text-sm text-gray-300 select-none cursor-pointer">
              Don't show me this again
            </label>
          </div>
        </div>
      </div>
    </Popup>
  );
};

// Wrapper component that handles when to show the popup
const EmailOptInPopupManager = () => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Check if user has already opted in or opted out
    const emailOptIn = localStorage.getItem("emailOptIn");
    const emailOptInHide = localStorage.getItem("emailOptInHide");
    if (!emailOptIn && !emailOptInHide) {
      setShowPopup(true);
    }
  }, []);

  const handleClose = () => {
    setShowPopup(false);
  };

  return <EmailOptInPopup isOpen={showPopup} onClose={handleClose} />;
};

export { EmailOptInPopupManager as default, EmailOptInPopup };
