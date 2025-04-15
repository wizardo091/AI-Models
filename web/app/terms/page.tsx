"use client";
import Navbar from "@/components/ui/Navbar";
import Spline from "@splinetool/react-spline";
import React from "react";

export default function Terms() {
  return (
    <main className="relative min-h-screen overflow-x-hidden text-white">
      {/* 3D Background */}
      <div
        className="fixed inset-0 z-0 hidden lg:block"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content */}
      <div
        style={{ zoom: 0.8 }}
        className="relative z-10 mt-24
      min-h-screen font-Ubuntu mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6"
      >
        <Navbar />

        {/* Hero Section */}
        <div className="text-center mb-12 md:mt-12 ">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Terms & Conditions
          </h1>
          <p className="text-lg md:text-xl text-[#aaa] max-w-3xl mx-auto">
            Effective Date: Feb 27, 2025
          </p>
        </div>

        {/* Content Sections */}
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* All content in one big card */}
          <div className="rounded-lg backdrop-blur-[12px] border border-[#333] p-6">
            {/* Introduction */}
            <div className="mb-8">
              <p className="leading-relaxed">
                Please read these Terms & Conditions ("Terms") carefully before
                using the Paca Models (the "Platform"). By accessing or using
                the Platform, you agree to be bound by these Terms. If you do
                not agree with any part of these Terms, you must not use the
                Platform.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 1. Introduction */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">1. Introduction</h2>
              <p className="leading-relaxed">
                Paca Models is a decentralized, automated platform that allows
                anyone to create their own tokens. The Platform facilitates the
                tokenization of HuggingFace open-source AI models that hold
                valid licenses, using a proprietary process developed by Paca
                Models. Additionally, when a token representing an AI model
                raises 15M PACA, a liquidity pool is automatically created on
                the Uniswap DEX.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 2. Acceptance of Terms */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                2. Acceptance of Terms
              </h2>
              <p className="mb-4 leading-relaxed">
                By using the Platform, you acknowledge that:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  You have read, understood, and agree to be bound by these
                  Terms.
                </li>
                <li>Your use of the Platform is at your sole risk.</li>
                <li>
                  You are responsible for conducting your own due diligence
                  before participating on the Platform, whether as a token
                  creator, developer, or token holder.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 3. Platform Use and Services */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                3. Platform Use and Services
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Tokenization Process:</strong> The Platform allows for
                  the tokenization of HuggingFace open-source AI models with
                  valid licenses. The process used for tokenization is
                  proprietary to Paca Models.
                </li>
                <li>
                  <strong>Liquidity Pool Creation:</strong> When a token
                  representing an AI model successfully raises 15M PACA (subject
                  to change), a liquidity pool is automatically created on the
                  Uniswap DEX.
                </li>
                <li>
                  <strong>Decentralized Nature:</strong> The Platform is
                  decentralized and automated. Paca Models does not manage or
                  control tokens or liquidity pools beyond providing the
                  infrastructure for their creation.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 4. Modifications and Cancellations */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                4. Modifications and Cancellations
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Right to Modify:</strong> Paca Models reserves the
                  right to change, modify, or discontinue any aspect of the
                  Platform at any time without prior notice.
                </li>
                <li>
                  <strong>Token Cancellation:</strong> Paca Models reserves the
                  right to cancel any token that has not raised the necessary
                  15M PACA. In such cases, any PACA contributed will be refunded
                  to the respective contributors at the sole discretion of Paca
                  Models.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 5. No Liability */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">5. No Liability</h2>
              <p className="mb-4 leading-relaxed">
                TO THE FULLEST EXTENT PERMITTED BY LAW, THE PLATFORM, INCLUDING
                PACA MODELS, ITS AFFILIATES, OFFICERS, DIRECTORS, AGENTS, AND
                EMPLOYEES, SHALL NOT BE LIABLE FOR ANY LOSSES, DAMAGES, OR
                EXPENSES ARISING OUT OF OR RELATED TO:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  YOUR USE OF THE PLATFORM OR YOUR RELIANCE ON ANY INFORMATION
                  PROVIDED THROUGH THE PLATFORM.
                </li>
                <li>
                  ANY ERRORS, OMISSIONS, INTERRUPTIONS, OR DELAYS IN THE
                  OPERATION OF THE PLATFORM.
                </li>
                <li>
                  ANY DECISIONS OR ACTIONS TAKEN AS A RESULT OF YOUR INTERACTION
                  WITH THE PLATFORM, INCLUDING THE CREATION, PURCHASE, OR SALE
                  OF TOKENS.
                </li>
                <li>
                  ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR
                  PUNITIVE DAMAGES, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH
                  DAMAGES.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 6. Due Diligence and Risk Acknowledgment */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                6. Due Diligence and Risk Acknowledgment
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>User Responsibility:</strong> All participants on the
                  Platform must perform their own research and due diligence
                  before engaging in any activities related to token creation,
                  development, or token holding.
                </li>
                <li>
                  <strong>Assumption of Risk:</strong> By using the Platform,
                  you acknowledge and agree that you assume all risks associated
                  with your participation. This includes, but is not limited to,
                  market risks, technological risks, and regulatory risks.
                </li>
                <li>
                  <strong>No Professional Advice:</strong> The Platform does not
                  provide financial, legal, or investment advice. You should
                  consult with appropriate professionals before making any
                  decisions based on the Platform's offerings.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 7. Governing Law and Jurisdiction */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                7. Governing Law and Jurisdiction
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Governing Law:</strong> These Terms shall be governed
                  by and construed in accordance with the laws of Panama.
                </li>
                <li>
                  <strong>Jurisdiction:</strong> Any disputes arising out of or
                  in connection with these Terms or the Platform shall be
                  subject to the exclusive jurisdiction of the courts located in
                  Panama City, Panama.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 8. Changes to These Terms */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                8. Changes to These Terms
              </h2>
              <p className="leading-relaxed">
                Paca Models reserves the right to modify these Terms at any time
                without notice. Your continued use of the Platform after any
                changes signifies your acceptance of the updated Terms. It is
                your responsibility to review these Terms periodically.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 9. Contact Information */}
            <div>
              <h2 className="text-2xl font-bold mb-4">
                9. Contact Information
              </h2>
              <p className="mb-4">
                For any questions or concerns regarding these Terms, please
                contact us at:
                <br />
                Email:{" "}
                <a
                  href="mailto:contact@alpacanetwork.ai"
                  className="hover:underline"
                >
                  contact@alpacanetwork.ai
                </a>
              </p>
              <p className="text-sm text-[#aaa]">
                We invite you to review our{" "}
                <a href="/privacy" className="hover:underline">
                  Privacy Policy
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
