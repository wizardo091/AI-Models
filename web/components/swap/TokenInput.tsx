import React, { useState } from "react";
import { IModel } from "@/lib/interface";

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
  tokenBalances: Record<string, string>;
  inputValue: string;
  onInputChange?: (value: string) => void;
  inputDisabled?: boolean;
  usdEquivalent?: string;
  onMaxClick?: () => void;
  onTokenSelect?: (token: Token) => void;
}

export const TokenInput: React.FC<TokenInputProps> = ({
  isBuyMode,
  isFromToken,
  selectedToken,
  tokens,
  modelData,
  ticker,
  tokenBalances,
  inputValue,
  onInputChange,
  inputDisabled = false,
  usdEquivalent,
  onMaxClick,
  onTokenSelect,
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
    ? tokenBalances.model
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
  const showMaxButton = !inputDisabled && !!onMaxClick;

  return (
    <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4 border border-[#484848]">
      <div className="flex items-center gap-2">
        <span className="text-[#666666] text-xs md:text-sm">From</span>
        <img
          src="/base-logo.svg"
          alt="Base"
          className="w-3 h-3 md:w-4 md:h-4"
        />
        <span className="text-[#666666] text-xs md:text-sm">Base</span>
      </div>
      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4">
        <div className="flex justify-between items-center">
          <div className="relative">
            <div
              className={`flex items-center gap-2 ${dropdownEnabled ? "cursor-pointer hover:bg-[#252525] p-1 md:p-2 rounded-lg" : ""}`}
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
              <span className="text-white text-base md:text-lg font-medium">
                {tokenName}
              </span>
              {dropdownEnabled && (
                <svg
                  width="10"
                  height="6"
                  viewBox="0 0 10 6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="opacity-50"
                >
                  <path
                    d="M1 1L5 5L9 1"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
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
            className="bg-transparent text-white text-xl md:text-2xl text-right min-w-0 w-full focus:outline-none"
            value={inputValue}
            onChange={(e) => onInputChange && onInputChange(e.target.value)}
            disabled={inputDisabled}
          />
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[#666666] text-xs md:text-sm">
            Balance: {balance}
          </span>
          <div className="flex items-center gap-2">
            {showMaxButton && (
              <div
                className="rounded-[8px] bg-custom-gradient cursor-pointer p-[1px] inline-block w-auto"
                onClick={onMaxClick}
                role="button"
              >
                <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[1px] bg-[#151515] w-auto">
                  <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px] w-auto">
                    <div className="w-auto px-[3px] py-[2px] sm:px-4 md:px-[8px] text-white whitespace-nowrap text-[10px] md:text-[14px]">
                      MAX
                    </div>
                  </div>
                </div>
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
