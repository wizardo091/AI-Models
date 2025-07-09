import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { debounce } from "lodash";
import { Abi, type Address, formatEther, parseEther, zeroAddress } from "viem";
import { toBigInt } from "ethers";
import { readContract, writeContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import FRouter from "@/abi/FRouter.json";
import Bonding from "@/abi/Bonding.json";
import PacaAI from "@/abi/PacaAI.json";
import uniswapRouter from "@uniswap/v2-periphery/build/IUniswapV2Router02.json";
import { ENVS } from "@/configuration";
import { TokenInput } from "@/components/swap/TokenInput";
import { GradientButton } from "@/components/ui/button";
import toast from "react-hot-toast";
import { IModel } from "@/lib/interface";
import { usePriceHistoryUpdate } from "@/hooks/usePriceHistoryUpdate";
import { useTokenBalances } from "@/hooks/useTokenBalances";

type Token = "PACA" | "USDC" | "WETH";

type TokenInfo = {
  icon: string;
  price: number;
  decimals: number;
  address: Address;
  balance: string;
};

type TokenDetails = Record<Token, TokenInfo>;

type TokenDetail = {
  Price: number;
  priceInPaca: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
  Holders: number;
  TotalSupply?: string;
  CirculatingSupply?: string;
};

interface SwapInterfaceProps {
  modelData: IModel;
  tokenAddress: string | null;
  agentTokenAddress: string | null;
  isGraduated: boolean;
  tokenDetail: TokenDetail | undefined;
  ticker: string | null;
}

const SwapInterface: React.FC<SwapInterfaceProps> = ({
  modelData,
  tokenAddress,
  agentTokenAddress,
  isGraduated,
  tokenDetail,
  ticker,
}) => {
  const { address: userAddress, isConnected } = useAccount();
  const [selectedToken, setSelectedToken] = useState<Token>("PACA");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [usdEquivalent, setUsdEquivalent] = useState("0.00");
  const [outputUsdEquivalent, setOutputUsdEquivalent] = useState("0.00");
  const [modelBalance, setModelBalance] = useState("0");

  const {
    balances: tokenBalances,
    getTokenBalance,
    refresh,
  } = useTokenBalances();

  useEffect(() => {
    if (!tokenAddress) return;
    getTokenBalance(tokenAddress).then(setModelBalance);
  }, [tokenAddress]);

  const tokens: TokenDetails = {
    PACA: {
      icon: "/alpaca.png",
      price: 0.0011, // Fixed PACA price
      decimals: 18,
      address: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.PACA,
    },
    USDC: {
      icon: "/usdc.png",
      price: 1, // USDC is always 1:1
      decimals: 6,
      address: ENVS.USDC_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.USDC,
    },
    WETH: {
      icon: "/weth.png",
      price: 0, // Will be fetched from CoinGecko
      decimals: 18,
      address: ENVS.WETH_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.WETH,
    },
  };

  // Fetch ETH price from CoinGecko
  useEffect(() => {
    const fetchEthPrice = async () => {
      try {
        const response = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
        );
        if (response.ok) {
          const data = await response.json();
          const ethPrice = data.ethereum.usd;
          tokens.WETH.price = ethPrice;
        }
      } catch (error) {
        console.error("Error fetching ETH price:", error);
      }
    };
    fetchEthPrice();
  }, []);

  // Calculate output amount based on known prices
  const calculateOutputAmount = useCallback(
    async (inputAmount: string) => {
      if (!inputAmount || isNaN(Number(inputAmount)) || !tokenAddress) {
        setToAmount("0");
        return;
      }
      try {
        if (!isGraduated) {
          // Calculate Swap fee for buy method
          const fee = (await readContract(config, {
            address: ENVS.FACTORY_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "buyTax",
          })) as bigint;

          const txFee = (fee * parseEther(inputAmount)) / toBigInt(100);

          // Fetch the output amount from FRouter contract
          const args = isBuyMode
            ? [
                tokenAddress,
                ENVS.PACAAI_CONTRACT_ADDRESS,
                parseEther(inputAmount) - txFee,
              ]
            : [tokenAddress, zeroAddress, parseEther(inputAmount)];
          const outputAmount = (await readContract(config, {
            address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: args,
          })) as bigint;

          setToAmount(formatEther(outputAmount) || "0");
        } else {
          const path = isBuyMode
            ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
            : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];

          // Fetch the estimated output amount from UniswapV2 Router Contract
          const outputAmount = (await readContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: [parseEther(inputAmount), path],
          })) as bigint[];

          setToAmount(formatEther(outputAmount[1]) || "0");
        }
      } catch (error) {
        console.error("Error calculating output amount:", error);
        setToAmount("0");
      }
    },
    [tokenAddress, isBuyMode, setToAmount, isGraduated, agentTokenAddress]
  );

  const debouncedCalculate = useMemo(
    () => debounce(calculateOutputAmount, 500),
    [calculateOutputAmount]
  );

  useEffect(() => {
    return () => {
      debouncedCalculate.cancel();
    };
  }, [debouncedCalculate]);

  // Calculate USD values
  const calculateUsdValue = useCallback(
    (amount: string, tokenType: Token | "MODEL") => {
      if (!amount || isNaN(Number(amount))) {
        return "0.00";
      }

      const amountNum = Number(amount);
      const price =
        tokenType === "MODEL"
          ? tokenDetail?.Price || 0
          : tokens[tokenType].price;

      return (amountNum * price).toFixed(4);
    },
    [tokenDetail, tokens]
  );

  // Update USD values when amounts change
  useEffect(() => {
    if (fromAmount) {
      const usdValue = calculateUsdValue(fromAmount, selectedToken);
      setUsdEquivalent(usdValue);
    } else {
      setUsdEquivalent("0.00");
    }
  }, [fromAmount, selectedToken, calculateUsdValue, setUsdEquivalent]);

  useEffect(() => {
    if (toAmount) {
      const targetToken = isBuyMode ? "MODEL" : selectedToken;
      const usdValue = calculateUsdValue(toAmount, targetToken);
      setOutputUsdEquivalent(usdValue);
    } else {
      setOutputUsdEquivalent("0.00");
    }
  }, [
    toAmount,
    isBuyMode,
    selectedToken,
    calculateUsdValue,
    setOutputUsdEquivalent,
  ]);

  // Handle max button click
  const handleMaxClick = useCallback(() => {
    const maxAmount = isBuyMode ? tokens[selectedToken].balance : modelBalance;
    setFromAmount(maxAmount);
    calculateOutputAmount(maxAmount);
  }, [isBuyMode, selectedToken, tokenBalances, calculateOutputAmount]);

  // Validate amount
  const validateAmount = useCallback(
    (value: string) => {
      // Allow empty string or "0"
      if (!value || value === "0") return true;

      const numValue = Number(value);
      const maxBalance = isBuyMode
        ? Number(tokens[selectedToken].balance)
        : Number(modelBalance);
      return !isNaN(numValue) && numValue <= maxBalance && numValue > 0;
    },
    [tokens, selectedToken, isBuyMode, tokenBalances]
  );

  // Get the updatePriceHistory function from the hook
  const { updatePriceHistory } = usePriceHistoryUpdate(tokenAddress);

  const percentOfBigInt = (value: bigint, percent: number): bigint => {
    return (value * BigInt(percent)) / BigInt(100);
  };

  const ensureAllowance = async ({
    token,
    spender,
    amount,
    isBuy,
  }: {
    token: string;
    spender: string;
    amount: bigint;
    isBuy: boolean;
  }): Promise<boolean> => {
    const abi = isBuy ? PacaAI.abi : FERC20.abi;

    const currentAllowance = (await readContract(config, {
      address: token as Address,
      abi: abi as Abi,
      functionName: "allowance",
      args: [userAddress as Address, spender],
    })) as bigint;

    if (currentAllowance >= amount) return true;

    setIsApproving(true);
    toast.loading("Approving tokens...", { id: "approve" });

    try {
      const approveTx = await writeContract(config, {
        address: token as Address,
        abi: abi as Abi,
        functionName: "approve",
        args: [spender, amount],
      });

      await publicClient.waitForTransactionReceipt({
        hash: approveTx,
        timeout: 60_000,
      });

      toast.success("Tokens approved successfully!", { id: "approve" });
      return true;
    } catch (err) {
      console.error("Token approval failed:", err);
      toast.error("Token approval failed", { id: "approve" });
      return false;
    } finally {
      setIsApproving(false);
    }
  };

  const performSwap = async ({
    amountIn,
    amountOutMin,
  }: {
    amountIn: bigint;
    amountOutMin?: bigint;
  }) => {
    setIsSwapping(true);
    toast.loading(
      `Swapping ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}...`,
      { id: "swap" }
    );

    try {
      const tx = isGraduated
        ? await writeContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName: "swapExactTokensForTokens",
            args: [
              amountIn,
              amountOutMin ?? BigInt(0),
              isBuyMode
                ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
                : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS],
              userAddress,
              Math.floor(Date.now() / 1000) + 60 * 20,
            ],
          })
        : await writeContract(config, {
            address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
            abi: Bonding.abi as Abi,
            functionName: isBuyMode ? "buy" : "sell",
            args: [amountIn, tokenAddress as Address],
          });

      await publicClient.waitForTransactionReceipt({
        hash: tx,
        timeout: 60_000,
      });

      toast.success("Swap confirmed!", { id: "swap" });

      setFromAmount("");
      setToAmount("");
      setUsdEquivalent("0.00");
      setOutputUsdEquivalent("0.00");
    } catch (err) {
      console.error("Swap failed:", err);
      toast.error("Swap transaction failed", { id: "swap" });
      throw err;
    } finally {
      setIsSwapping(false);
    }
  };

  const handleSwap = useCallback(async () => {
    if (!isConnected || !fromAmount || !tokenAddress) return;

    const amountInBigInt = parseEther(fromAmount);

    const tokenToApprove = isBuyMode
      ? ENVS.PACAAI_CONTRACT_ADDRESS
      : (isGraduated ? agentTokenAddress : tokenAddress)!;

    const spender = isGraduated
      ? ENVS.UNISWAP_ROUTER_ADDRESS
      : ENVS.ROUTER_CONTRACT_ADDRESS;

    const approvalSuccess = await ensureAllowance({
      token: tokenToApprove,
      spender,
      amount: amountInBigInt,
      isBuy: isBuyMode,
    });

    if (!approvalSuccess) return;

    try {
      const amountOutMin = isGraduated
        ? percentOfBigInt(parseEther(toAmount), 95) // 5% slippage buffer
        : undefined;

      await performSwap({
        amountIn: amountInBigInt,
        amountOutMin,
      });

      await refresh();
      if (tokenAddress) {
        const modelBal = await getTokenBalance(tokenAddress);
        setModelBalance(modelBal);
      }
      await updatePriceHistory();
    } catch (err) {
      console.error("Swap error:", err);
    }
  }, [
    isConnected,
    fromAmount,
    toAmount,
    tokenAddress,
    agentTokenAddress,
    isBuyMode,
    isGraduated,
    selectedToken,
    modelData.id,
    getTokenBalance,
    refresh,
    updatePriceHistory,
  ]);

  return (
    <div
      className={`flex flex-col w-full bg-white/5 border-2 border-[#484848] rounded-lg p-5 lg:p-8 gap-5 backdrop-blur-xl`}
    >
      <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl text-center w-full block">
        Swap
      </span>
      <div className="flex flex-col w-full items-center border-t-[1px] border-white border-opacity-20 gap-4 pt-4">
        <div className="flex flex-col w-full gap-4">
          {/* From Token */}
          <TokenInput
            isBuyMode={isBuyMode}
            isFromToken={true}
            selectedToken={selectedToken}
            tokens={tokens}
            modelData={modelData}
            ticker={ticker}
            tokenBalances={tokenBalances}
            inputValue={fromAmount}
            onInputChange={setFromAmount}
            inputDisabled={isApproving || isSwapping}
            usdEquivalent={usdEquivalent}
            onMaxClick={handleMaxClick}
            onTokenSelect={setSelectedToken}
          />

          {/* Swap Icon */}
          <div
            className="relative h-8 md:h-10 w-full flex items-center justify-center cursor-pointer"
            onClick={() => {
              setIsBuyMode(!isBuyMode);
              setFromAmount("");
              setToAmount("");
              setUsdEquivalent("0.00");
              setOutputUsdEquivalent("0.00");
            }}
          >
            <div className="absolute bg-[#0D0D0D] p-1 md:p-2 rounded-full">
              <div className="bg-[#151515] p-1 md:p-2 rounded-full border border-[#333333] hover:bg-[#252525]">
                <img
                  src="/swap.svg"
                  alt="Swap"
                  className="w-4 h-4 md:w-5 md:h-5"
                />
              </div>
            </div>
          </div>

          {/* To Token */}
          <TokenInput
            isBuyMode={isBuyMode}
            isFromToken={false}
            selectedToken={selectedToken}
            tokens={tokens}
            modelData={modelData}
            ticker={ticker}
            tokenBalances={tokenBalances}
            inputValue={toAmount}
            inputDisabled={true}
            usdEquivalent={outputUsdEquivalent}
            onTokenSelect={setSelectedToken}
          />

          {/* Swap Button */}
          {isConnected ? (
            <GradientButton
              name={
                isApproving
                  ? "Approving..."
                  : isSwapping
                    ? "Swapping..."
                    : isBuyMode
                      ? "Buy"
                      : "Sell"
              }
              isActive={true}
              onClick={handleSwap}
              disabled={isApproving || isSwapping}
            />
          ) : (
            <div
              className="w-full bg-gradient-to-r from-[#FF6B6B] to-[#6FCFB2] p-[1px] rounded-xl"
              style={{
                backgroundImage:
                  "linear-gradient(93.06deg, rgb(255, 107, 107) 2.66%, rgb(111, 207, 178) 98.99%)",
              }}
            >
              <button className="w-full h-12 md:h-14 rounded-xl font-medium text-base md:text-lg bg-[#151515] text-white hover:bg-opacity-90 transition-all">
                Connect Wallet
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SwapInterface;
