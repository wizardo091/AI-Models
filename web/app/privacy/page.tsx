"use client";
import Navbar from "@/components/ui/Navbar";
import Spline from "@splinetool/react-spline";
import React from "react";

export default function Privacy() {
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
            Privacy Policy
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
                Paca Models ("we," "our," or "us"), an app under the Alpaca
                Network umbrella, is committed to protecting your privacy. This
                Privacy Policy explains how we collect, use, disclose, and
                safeguard your information when you use our mobile application
                (the "App"). Please read this policy carefully. If you do not
                agree with any part of this policy, please do not use the App.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 1. Information We Collect */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                1. Information We Collect
              </h2>
              <h3 className="text-xl font-bold mb-2">Personal Information</h3>
              <p className="mb-4 leading-relaxed">
                When you use our App, we may collect the following personal
                information that you voluntarily provide:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Contact Information:</strong> Your name, email
                  address, and other similar details.
                </li>
                <li>
                  <strong>Profile Information:</strong> Details you choose to
                  include in your user profile.
                </li>
                <li>
                  <strong>Wallet Address:</strong> Information related to your
                  digital wallet.
                </li>
              </ul>

              <h3 className="text-xl font-bold mt-4 mb-2">Activity Data</h3>
              <p className="mb-4 leading-relaxed">
                We also collect data on your previous activity on the platform.
                This includes:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Usage Data:</strong> Information about how you
                  interact with the App, including pages viewed and features
                  used.
                </li>
              </ul>
              <p className="mt-2 leading-relaxed">
                <strong>Note:</strong> We do not collect any location data.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 2. How We Use Your Information */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                2. How We Use Your Information
              </h2>
              <p className="mb-4 leading-relaxed">
                We use the information we collect to:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Provide and Improve Our Service:</strong> Deliver the
                  App's features and continuously enhance its performance.
                </li>
                <li>
                  <strong>Personalize Your Experience:</strong> Tailor content
                  and features to your interests.
                </li>
                <li>
                  <strong>Communication:</strong> Send you updates, support
                  messages, and other relevant notifications.
                </li>
                <li>
                  <strong>Analytics:</strong> Monitor and analyze usage trends
                  to better understand how our App is used.
                </li>
                <li>
                  <strong>Legal Compliance:</strong> Meet legal obligations and
                  respond to lawful requests.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 3. Sharing of Your Information */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                3. Sharing of Your Information
              </h2>
              <p className="mb-4 leading-relaxed">
                We value your privacy and do not sell your personal information.
                However, we may share your data under the following
                circumstances:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Service Providers:</strong> With trusted third-party
                  vendors who assist us in operating the App and delivering
                  related services, under strict confidentiality agreements.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> When required by law or
                  in response to valid legal requests (e.g., subpoenas, court
                  orders).
                </li>
                <li>
                  <strong>Business Transfers:</strong> In connection with
                  mergers, acquisitions, or asset transfers, your information
                  may be included as part of the transaction.
                </li>
                <li>
                  <strong>Aggregated Data:</strong> We may share aggregated or
                  anonymized data that does not identify you personally.
                </li>
              </ul>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 4. Data Security */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">4. Data Security</h2>
              <p className="leading-relaxed">
                We implement industry-standard security measures to protect your
                information from unauthorized access, alteration, disclosure, or
                destruction. However, please note that no method of transmission
                over the Internet or electronic storage is completely secure, so
                we cannot guarantee absolute security.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 5. Data Retention */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">5. Data Retention</h2>
              <p className="leading-relaxed">
                We retain your personal information only for as long as
                necessary to provide the services you have requested or to
                comply with our legal obligations. When your data is no longer
                needed, we will take reasonable steps to delete or anonymize it.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 6. Your Rights */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">6. Your Rights</h2>
              <p className="mb-4 leading-relaxed">
                Depending on your location, you may have certain rights
                regarding your personal data, including:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Access:</strong> Request access to your personal data.
                </li>
                <li>
                  <strong>Correction:</strong> Request correction of any
                  inaccurate or incomplete information.
                </li>
                <li>
                  <strong>Deletion:</strong> Request deletion of your personal
                  data.
                </li>
                <li>
                  <strong>Objection/Restriction:</strong> Object to or restrict
                  certain processing activities.
                </li>
                <li>
                  <strong>Data Portability:</strong> Request a copy of your data
                  in a structured, commonly used format.
                </li>
              </ul>
              <p className="mt-2 leading-relaxed">
                To exercise these rights or if you have any privacy-related
                questions, please contact us using the information provided
                below.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 7. Third-Party Links */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">7. Third-Party Links</h2>
              <p className="leading-relaxed">
                Our App may include links to third-party websites or services
                that are not operated by us. We are not responsible for the
                privacy practices or the content of these third-party sites. We
                encourage you to review the privacy policies of any third-party
                sites you visit.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 8. Children's Privacy */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">8. Children's Privacy</h2>
              <p className="leading-relaxed">
                Our App is not intended for children under the age of 13. We do
                not knowingly collect personal information from children under
                13. If you believe that a child under 13 has provided us with
                personal information, please contact us immediately so we can
                take appropriate action.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 9. Changes to This Privacy Policy */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">
                9. Changes to This Privacy Policy
              </h2>
              <p className="leading-relaxed">
                We may update this Privacy Policy periodically. When we make
                changes, we will update the "Effective Date" at the top of this
                document and, where appropriate, notify you via the App or by
                email. Your continued use of the App after any changes signifies
                your acceptance of the updated Privacy Policy.
              </p>
            </div>

            <hr className="border-[#333] my-8" />

            {/* 10. Contact Us */}
            <div>
              <h2 className="text-2xl font-bold mb-4">10. Contact Us</h2>
              <p className="mb-4">
                If you have any questions or concerns regarding this Privacy
                Policy or our data practices, please contact us at:
                <br />
                Email:{" "}
                <a
                  href="mailto:contact@alpacanetwork.ai"
                  className="hover:underline"
                >
                  contact@alpacanetwork.ai
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
