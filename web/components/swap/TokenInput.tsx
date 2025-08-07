import React, { useState } from "react";
import { IModel } from "@/lib/interface";
import { GradientButton } from "../ui/button";
import { ChevronDown } from "lucide-react";
import { Balances } from "@/contexts/BalanceContext";

export type Token = "PACA" | "USDC" | "WETH";

interface TokenInfo {
  icon: string;
  price: number;
  decimals: number;
  address: string;
  balance: string;
}

interface TokenDetails {
  [key: string]: TokenInfo;
}

interface TokenInputProps {
  isBuyMode: boolean;
  isFromToken: boolean;
  selectedToken: Token;
  tokens: TokenDetails;
  modelData: IModel;
  ticker: string | null;
  modelBalance: string;
  tokenBalances: Balances;
  inputValue: string;
  onInputChange?: (value: string) => void;
  inputDisabled?: boolean;
  usdEquivalent?: string;
  handlePercentageClick?: (percentage: number) => void;
  onTokenSelect?: (token: Token) => void;
  isLoading?: boolean;
}

export const TokenInput: React.FC<TokenInputProps> = ({
  isBuyMode,
  isFromToken,
  selectedToken,
  tokens,
  modelData,
  ticker,
  modelBalance,
  inputValue,
  onInputChange,
  inputDisabled = false,
  usdEquivalent,
  handlePercentageClick,
  onTokenSelect,
  isLoading = false,
}) => {
  // Internal dropdown state
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Determine which token to display
  const isModelToken =
    (isFromToken && !isBuyMode) || (!isFromToken && isBuyMode);
  const tokenIcon = isModelToken
    ? modelData.authorData.avatarUrl
    : tokens[selectedToken].icon;
  const tokenName = isModelToken ? ticker || "" : selectedToken;
  const balance = isModelToken
    ? modelBalance || "0"
    : tokens[selectedToken].balance;

  // Dropdown is enabled for: fromToken+buyMode OR toToken+sellMode
  const dropdownEnabled =
    (isFromToken && isBuyMode) || (!isFromToken && !isBuyMode);
  const tokenList = Object.keys(tokens).map((token) => ({
    icon: tokens[token as Token].icon,
    name: token,
  }));

  // Placeholder logic
  const placeholder = isBuyMode ? "0" : "0.00";

  // Show max button only if input is enabled and editable
  const showMaxButton = !inputDisabled && !!handlePercentageClick;

  return (
    <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4 border border-[#484848]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src="/base-logo.svg"
            alt="Base"
            className="w-3 h-3 md:w-4 md:h-4"
          />
          <span className="text-[#666666] text-xs md:text-sm">Base</span>
        </div>
        {showMaxButton && (
          <div className="flex items-center gap-2">
            <GradientButton
              onClick={() => handlePercentageClick(0.25)}
              name="25%"
              className="text-xs md:text-xs px-0 py-0 h-full !leading-none"
              outerClass="h-[28px]"
              isActive
            >
              25%
            </GradientButton>
            <GradientButton
              onClick={() => handlePercentageClick(0.5)}
              name="50%"
              className="text-xs md:text-xs px-0 py-0 h-full !leading-none"
              outerClass="h-[28px]"
              isActive
            >
              50%
            </GradientButton>
            <GradientButton
              onClick={() => handlePercentageClick(0.75)}
              name="75%"
              className="text-xs md:text-xs px-0 py-0 h-full !leading-none"
              outerClass="h-[28px]"
              isActive
            >
              75%
            </GradientButton>
            <GradientButton
              onClick={() => handlePercentageClick(1)}
              name="MAX"
              className="text-xs md:text-xs px-0 py-0 h-full !leading-none"
              outerClass="h-[28px]"
              isActive
            >
              MAX
            </GradientButton>
          </div>
        )}
      </div>

      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl">
        <div className="flex justify-between items-center">
          <div className="relative">
            <div
              className={`flex items-center gap-2 w-max rounded-lg -ml-2 p-2 ${dropdownEnabled ? "hover:bg-[#252525] hover:cursor-pointer" : ""}`}
              onClick={
                dropdownEnabled
                  ? () => setDropdownOpen(!dropdownOpen)
                  : undefined
              }
            >
              <img
                src={tokenIcon}
                className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                alt={tokenName}
              />
              <span className="text-white text-base md:text-lg truncate max-w-40">
                {tokenName}
              </span>
              {dropdownEnabled && <ChevronDown className="h-5 w-5 -ml-1" />}
            </div>
            {dropdownEnabled && dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 bg-black/50 z-[100]"
                  onClick={() => setDropdownOpen(false)}
                />
                <div
                  className="absolute top-full left-0 mt-2 w-48 bg-[#151515] border border-[#333333] rounded-xl shadow-lg z-[101]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tokenList.map((token) => (
                    <div
                      key={token.name}
                      className="flex items-center gap-2 p-2 md:p-3 hover:bg-[#252525] cursor-pointer first:rounded-t-xl last:rounded-b-xl"
                      onClick={() => {
                        onTokenSelect && onTokenSelect(token.name as Token);
                        setDropdownOpen(false);
                      }}
                    >
                      <img
                        src={token.icon}
                        className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                        alt={token.name}
                      />
                      <span className="text-white text-base md:text-lg">
                        {token.name}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <input
            type="text"
            placeholder={placeholder}
            className={`bg-transparent text-white text-xl md:text-2xl text-right min-w-0 w-fit focus:outline-none ${isLoading ? 'opacity-50 blur-[0.5px]' : ''}`}
            value={inputValue}
            onChange={(e) => onInputChange && onInputChange(e.target.value)}
            disabled={inputDisabled}
          />
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[#666666] text-xs md:text-sm">
            Balance: {parseFloat(balance).toFixed(2)}
          </span>
          <div className="flex items-center gap-2">
            {isLoading && (
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-[#666666] rounded-full animate-pulse"></div>
                <div className="w-1.5 h-1.5 bg-[#666666] rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-1.5 h-1.5 bg-[#666666] rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              </div>
            )}
            <span className="text-[#666666] text-xs md:text-sm">
              ≈ ${usdEquivalent}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
