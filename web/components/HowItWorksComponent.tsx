"use client";

import React from "react";

import Navbar from "./ui/Navbar";

export function HowItWorksComponent() {
  return (
    <div
      className="text-[#fff] font-Ubuntu grid grid-rows-[auto_1fr_auto] items-center justify-items-center min-h-screen p-4 mx-auto w-full"
      style={{ zoom: 0.8 }}
    >
      <Navbar />
      <main className="flex flex-col lg:flex-row mx-auto gap-5 mt-20 pt-16 lg:pt-20 lg:mt-12 lg:row-start-2 row-start-4 items-center w-full ">
        <div
          className={`flex flex-col items-center lg:justify-center bg-contain bg-no-repeat bg-center w-full `}
        >
          <div className="flex items-start flex-col justify-start w-full gap-2 pb-10">
            <span className="text-[28px] sm:text-[32px] md:text-[36px] font-Ubuntu font-bold">
              Learn More
            </span>{" "}
            <span className="text-[14px] sm:text-[16px] md:text-[21px] font-Ubuntu font-normal">
              Welcome to PacaModels, your gateway to fair-launched, open-source
              AI model tokens. Below, we'll walk through each step of our
              process in detail and clarify what makes our platform unique.
            </span>
          </div>

          <div className="flex flex-col w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <div className="flex flex-col gap-2">
                <div className="grid-item bg-[#151515] h-fit border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-bold font-Ubuntu">
                    🤗 Step 1: Model Selection
                  </p>
                </div>
                <div className="grid-item bg-[#FFFFFF04] h-fit border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-Ubuntu">
                    Pick a top, commercially licensed AI model from
                    HuggingFace.com.
                    <br />
                    <br />
                    <b>Why Hugging Face?</b>
                    <br /> Hugging Face is the go-to platform for open-source AI
                    models, complete with transparent metrics, documentation,
                    and licensing details. However, not all Hugging Face models
                    have commercial licenses. Only models marked with an open,
                    commercial-friendly license can be tokenized on the
                    PacaModels platform.
                    <br />
                    <br />
                    <b>How to Check Licenses:</b>
                    <br /> On each model's Hugging Face page, you'll typically
                    see a License section or badge. Confirm it allows commercial
                    use—if it's missing or unclear, consult the model's
                    documentation. This ensures any model you choose is fully
                    compliant and ready for tokenization, protecting both you
                    and the original developer.
                    <br />
                    <br />
                    <b>Fair Launch Philosophy</b> <br />
                    There's no presale and no team allocation—all model tokens
                    start on equal footing. This approach promotes transparency
                    and ensures open access for developers, investors, and
                    hobbyists alike.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid-item bg-[#151515] h-fit border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-bold font-Ubuntu">
                    🚀 Step 2: Training Phase
                  </p>
                </div>
                <div className="grid-item bg-[#FFFFFF04] h-full border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-Ubuntu">
                    Acquire the $MODEL token before Singularity.
                    <br />
                    <br />
                    <b>What is Singularity?</b>
                    <br /> Singularity is a milestone (currently set at 15M
                    PACA) that represents a critical mass for the token.
                    Purchasing tokens before reaching this threshold can provide
                    substantial growth potential for early adopters.
                    <br />
                    <br />
                    <b>How to Buy?</b>
                    <br /> On our platform, visit the specific token page for
                    the model you've selected. You'll see live price charts and
                    tools to connect your wallet. Choose your purchase amount,
                    confirm, and you're officially a token holder.
                    <br />
                    <br />
                    <b>Fair Launch Philosophy</b> <br />
                    There's no presale and no team allocation—all model tokens
                    start on equal footing. This approach promotes transparency
                    and ensures open access for developers, investors, and
                    hobbyists alike.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid-item bg-[#151515] h-fit border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-bold font-Ubuntu">
                    🦙 Step 3: Convergence
                  </p>
                </div>
                <div className="grid-item bg-[#FFFFFF04] h-full border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-Ubuntu">
                    You can buy or sell any time before Singularity.
                    <br />
                    <br />
                    <b>Flexible Trading</b>
                    <br /> The token remains tradable on our platform, allowing
                    you to buy or sell at any point to lock in gains or minimize
                    losses. This approach provides more liquidity and
                    flexibility than traditional project launches.
                    <br />
                    <br />
                    <b>Community-Driven Growth</b>
                    <br /> During Convergence, model creators often share
                    updates or improvements. Community members help spread the
                    word, driving awareness and potential token price growth as
                    it inches closer to Singularity.
                    <br />
                    <br />
                    <b>Fair Launch Philosophy</b> <br />
                    There's no presale and no team allocation—all model tokens
                    start on equal footing. This approach promotes transparency
                    and ensures open access for developers, investors, and
                    hobbyists alike.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid-item bg-[#151515] h-fit border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-bold font-Ubuntu">
                    ♾️ Step 4: Singularity
                  </p>
                </div>
                <div className="grid-item bg-[#FFFFFF04] h-full border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
                  <p className="text-[14px] sm:text-[16px] md:text-[21px] font-Ubuntu">
                    At 15M PACA, a liquidity pool on Uniswap is automatically
                    created, pairing the $MODEL token with $PACA.
                    <br />
                    <br />
                    <b>Automatic Listing</b>
                    <br /> Once the token hits the 15M PACA threshold, a smart
                    contract automatically lists it on Uniswap, using $PACA as
                    the pair. This brings deeper liquidity and broader market
                    exposure by tapping into the decentralized exchange (DEX)
                    ecosystem.
                    <br />
                    <br />
                    <b>Liquidity Lock & Burn</b>
                    <br /> To reduce the risk of a liquidity "rug pull," all LP
                    tokens are locked and then burned. This fosters stability
                    and creates a deflationary token economy, benefiting token
                    holders, creators, and the community at large.
                    <br />
                    <br />
                    <b>Fair Launch Philosophy</b> <br />
                    There's no presale and no team allocation—all model tokens
                    start on equal footing. This approach promotes transparency
                    and ensures open access for developers, investors, and
                    hobbyists alike.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid-item bg-[#FFFFFF04] h-full mt-5 border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-start justify-center w-full">
                <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular w-full">
                  <b className="text-[24px] sm:text-[28px] md:text-[36px] font-Ubuntu">
                    Model Development Fees
                  </b>
                  <br />
                  <br />
                  Each $MODEL token trade incurs a 1% fee. An additional 2π
                  (6.3%) from $MODEL token trades is set aside at Singularity
                  for:
                  <br />• 1π is allocated to $PACA stakers <br />• 1π is
                  reserved for the original Hugging Face model developer, who
                  can claim $MODEL tokens at any time to cover maintenance,
                  infrastructure, and inference costs
                  <br />
                  <br />
                  This structure helps keep models public goods, readily
                  accessible to a global community of AI agents.
                </div>
              </div>
            </div>
            <div className="grid-item bg-[#FFFFFF04] h-full mt-5 border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-start justify-center w-full">
                <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular w-full">
                  <b className="text-[24px] sm:text-[28px] md:text-[36px] font-Ubuntu">
                    Frequently Asked Questions
                  </b>
                  <br />
                  <br />
                  <b>Why is there no presale?</b>
                  <br /> Fairness and transparency are top priorities—everyone
                  gains access at the same time, with no early allocation for
                  team members or private investors.
                  <br />
                  <br />
                  <b>Can the model developer claim their tokens immediately?</b>
                  <br /> Yes. As soon as the token is live, the original Hugging
                  Face model developer can claim their allotted share at any
                  point, incentivizing ongoing improvements to the model.
                  <br />
                  <br />
                  <b>How do I stake $PACA tokens?</b>
                  <br /> Visit our "Staking" page. Staking earns you part of the{" "}
                  <b>2π</b> fees.
                  <br />
                  <br />
                  <b>Is 15M PACA a fixed threshold for all models?</b>
                  <br /> No. We chose 15M PACA as a practical milestone that
                  balances early investment opportunities with the liquidity
                  needed for a robust token economy once Singularity is reached.
                  We aim for the total raise to be $25k–$50k in value. Because
                  the PACA price is dynamic, the raise cap may be adjusted if
                  $PACA's price changes.
                </div>
              </div>
            </div>

            <div className="grid-item bg-[#FFFFFF04] h-full mt-5 border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-start justify-center w-full">
                <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular w-full">
                  <b className="text-[24px] sm:text-[28px] md:text-[36px] font-Ubuntu">
                    Ready to Dive In?
                  </b>
                  <br />
                  <br />
                  Return to PacaModels to get started and join a growing
                  community reshaping the open-source AI landscape. If you need
                  more assistance, check out our additional resources below.
                </div>
              </div>
            </div>

            <div className="grid-item bg-[#FFFFFF04] h-full mt-5 border border-[#FFFFFF20] backdrop-blur-[12px] rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-start justify-center w-full">
                <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular w-full">
                  <b className="text-[24px] sm:text-[28px] md:text-[36px] font-Ubuntu">
                    Additional Resources
                  </b>
                  <br />
                  <br />
                  <b>Telegram Support</b>
                  <br />
                  <b>Detailed Documentation</b>
                  <br />
                  <b>Join Our Discord</b>
                  <br />
                  <br />
                  Welcome to the future of AI—fair-launched and
                  community-driven.
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <footer className="lg:row-start-3 row-start-6 mt-10 lg:mt-0 flex gap-6 flex-wrap items-center justify-center w-full py-4">
        <div className="flex flex-col items-center justify-center">
          <div className="flex flex-col">
            <img
              src="/alpaca-faded-icon.svg"
              alt="Alpaca Logo"
              className="w-auto h-[40px] sm:h-[50px]"
            />
          </div>
          <div className="flex font-Ubuntu text-[12px] sm:text-[14px] md:text-[16px] text-[#FFFFFF33] text-center">
            © 2024 Alpaca Network. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
