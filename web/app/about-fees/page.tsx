"use client";
import Navbar from "@/components/ui/Navbar";
import Spline from "@splinetool/react-spline";
import React from "react";

export default function AboutFees() {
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
            About Paca Models & Fee Structure
          </h1>
          <p className="text-lg md:text-xl text-[#aaa] max-w-3xl mx-auto">
            Empowering AI innovation through decentralized finance and community
            ownership
          </p>
        </div>

        {/* Content Sections */}
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* All content in one big card */}
          <div className="rounded-lg backdrop-blur-[12px] border border-[#333] p-6">
            {/* About Paca Models */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">About Paca Models</h2>
              <p className="leading-relaxed">
                Paca Models is a groundbreaking decentralized platform built by
                Alpaca Network that pioneers the integration of open source AI
                with decentralized finance (DeFi). Our platform empowers anyone
                from AI enthusiasts to non-technical users to create and co-own
                tokens representing cutting-edge AI models. By transforming AI
                models into tradeable tokens, we unlock new funding mechanisms
                and revenue streams, enabling sustainable support for millions
                of AI developers and model maintainers around the globe.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* Hugging Face Connection */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                The Hugging Face Connection
              </h2>
              <p className="leading-relaxed">
                At the heart of our ecosystem is our integration with Hugging
                Face, the world's largest repository of open source AI models,
                currently hosting over 1.5 million models. Hugging Face serves
                as a trusted hub for high-quality, state-of-the-art machine
                learning technologies. By connecting to this vast resource, Paca
                Models gives AI developers and other AI enthusiasts the ability
                to easily tokenize opensource models that have the valid
                licenses, increasing mindshare towards select models,
                democratizing access to liquidity for AI devs, and providing
                broader access to world-class AI models for the web3 community.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* Vision and Mission */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                Our Vision and Mission
              </h2>
              <p className="mb-6 leading-relaxed">
                Paca Models is driven by a singular mission: to make
                decentralized open source AI accessible to everyone, regardless
                of economic status. We believe that advanced AI should not be
                the exclusive domain of well-funded institutions or tech giants.
                Instead, our platform is designed to:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h3 className="font-semibold text-lg mb-2">
                    Empower Innovation
                  </h3>
                  <p className="text-sm">
                    Provide AI developers and model maintainers with
                    sustainable, market-driven funding mechanisms.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">
                    Democratize Access
                  </h3>
                  <p className="text-sm">
                    Enable non-technical users to participate in and support the
                    AI economy through a simple, transparent process.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">
                    Foster Collaboration
                  </h3>
                  <p className="text-sm">
                    Increase the mindshare of AI models while ensuring liquidity
                    and long-term support for those who build and maintain these
                    models.
                  </p>
                </div>
              </div>
              <p className="mt-4 leading-relaxed">
                Our vision is to create a user-owned, transparent, and
                market-driven AI ecosystem where every participant plays a vital
                role in advancing AI development.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* How It Works */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">How Paca Models Works</h2>
              <p className="mb-4 leading-relaxed">
                Paca Models introduces a straightforward, four-step process to
                tokenize AI models and integrate DeFi primitives into the AI
                development pipeline:
              </p>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#333] flex items-center justify-center font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">
                      Model Selection & Fair Launch
                    </h3>
                    <p>
                      Anyone can kickstart a model token by copying and pasting
                      the URL of a selected Hugging Face model. This fair launch
                      process ensures no pre-mine or insider allocations, giving
                      every participant an equal opportunity.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#333] flex items-center justify-center font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">
                      Training Phase
                    </h3>
                    <p>
                      During this phase, participants purchase the newly
                      launched model tokens as the model gains traction. Buyers
                      can enter the market before the token reaches its
                      "singularity" point, where it raises the necessary
                      threshold of 15M PACA*.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#333] flex items-center justify-center font-bold">
                    3
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">Convergence</h3>
                    <p>
                      As the market for the model token matures, participants
                      can trade tokens to lock in profits or accept losses based
                      on market dynamics. This phase allows the community to
                      gauge the true value and potential of the AI model.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#333] flex items-center justify-center font-bold">
                    4
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">
                      Singularity & Automated Liquidity
                    </h3>
                    <p>
                      Once the token raises 15M PACA*, an automated process
                      creates a liquidity pool on Uniswap. This liquidity pool,
                      designed with deflationary economics (through locked or
                      burned LP tokens), ensures ongoing stability and support
                      for the tokenized model.
                    </p>
                  </div>
                </div>
              </div>
              <p className="mt-4 leading-relaxed">
                Additionally, top-performing models are periodically selected
                for an Initial Model Offering (IMO), further driving development
                and integration into broader AI ecosystems.
              </p>
              <p className="text-sm text-[#aaa] italic mt-4">
                *Subject to change at any time
              </p>

              <div className="mt-6">
                <h3 className="font-semibold text-lg mb-2">
                  User-Friendly and Inclusive
                </h3>
                <p className="leading-relaxed">
                  Paca Models is designed with simplicity in mind. Our intuitive
                  interface means that no technical expertise is required
                  whether you're launching a model token, trading in the market,
                  or providing liquidity. This ease-of-use is central to our
                  mission of democratizing access to AI, ensuring that anyone
                  can participate in the AI economy and help shape the future of
                  open source technology.
                </p>
              </div>
            </div>

            <hr className="border-[#333] my-8" />

            {/* Fee Structure */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">Fee Structure</h2>
              <p className="mb-4 leading-relaxed">
                To maintain a sustainable and robust platform, Paca Models
                employs a transparent fee structure that supports continuous
                innovation and infrastructure development.
              </p>
              <div className="space-y-6">
                <div className="border-l-2 border-[#555] pl-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                    <h3 className="font-semibold">Trading Fees**</h3>
                    <span className="font-bold">1%</span>
                  </div>
                  <p className="mb-2">
                    Every transaction on the platform is subject to a 1% fee.
                    These fees are reinvested into maintaining the platform,
                    enhancing security, and model inference costs, to ensure
                    that the model can be used by as many people as possible,
                    while providing a reliable and efficient user experience for
                    both AI Agents and real world users.
                  </p>
                </div>

                <div className="border-l-2 border-[#555] pl-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                    <h3 className="font-semibold">
                      Token Creation Deposit Fee
                    </h3>
                    <span className="font-bold">Π (3.14%) (471,000 PACA)</span>
                  </div>
                  <p className="mb-2">
                    When creating a new token, a 3.14% fee is charged in PACA,
                    meaning 471,000 PACA. This is paid back in full upon
                    reaching singularity and having the token trading on an
                    official Dex (upon raising 15M PACA). This ensures no one
                    can snipe all the models at once, and helps democratize the
                    access to the model pre-singularity for both AI Agents and
                    Web3 enthusiasts.
                  </p>
                </div>

                <div className="border-l-2 border-[#555] pl-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                    <h3 className="font-semibold">Token Listing Fees</h3>
                    <span className="font-bold">2π% (6.28%)</span>
                  </div>
                  <p className="mb-2">
                    For every model token launch, a fixed fee of 2π% is
                    deducted. This fee is used to support ongoing model
                    development and ecosystem growth, and is allocated as
                    follows (with distribution percentages subject to change via
                    platform governance, though the total fee remains fixed):
                  </p>
                  <ul className="list-disc pl-5 space-y-1 mt-2 text-sm">
                    <li>
                      Developer Incentives: A portion is allocated to the
                      developer responsible for creating and maintaining the AI
                      model.
                    </li>
                    <li>
                      Staking Rewards: A portion is distributed to users staking
                      on PacaDAO, ensuring liquidity and long-term ecosystem
                      stability.
                    </li>
                    <li>
                      Platform Sustainability: A portion is retained by PacaDAO
                      to fund ongoing development and infrastructure
                      improvements.
                    </li>
                    <li>
                      Model Creator Incentives: A portion is provided to the
                      original model creator to further encourage the continuous
                      contribution of high-quality, open source AI models.
                    </li>
                  </ul>
                </div>
              </div>

              <p className="mt-6 leading-relaxed">
                All fees, including trading, raise, and token listing fees, are
                subject to change at any time at the sole discretion of Paca
                Models without prior notice. By using our Platform, you
                acknowledge and agree to be bound by the current fee schedule as
                posted on our website or within the Platform. Any modifications
                to the fee structure will be effective immediately upon posting.
                It is your responsibility to review the fee schedule
                periodically to stay informed of any updates. Paca Models shall
                not be liable for any losses or damages resulting from such
                changes.
              </p>

              <p className="text-sm text-[#aaa] italic mt-6">
                **All fees are subject to change at any time
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* Contact */}
            <div>
              <h2 className="text-2xl font-bold mb-4">Contact Us</h2>
              <p className="mb-4">
                For any questions about our platform or fee structure, please
                contact us at{" "}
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
                , and{" "}
                <a href="/terms" className="hover:underline">
                  Terms & Conditions
                </a>{" "}
                for detailed information regarding our data practices and usage
                terms.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
