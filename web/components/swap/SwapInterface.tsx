import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { debounce } from "lodash";
import { Abi, type Address, formatUnits, parseUnits, zeroAddress } from "viem";
import { toBigInt } from "ethers";
import { readContract, writeContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FRouter from "@/abi/FRouter.json";
import FFactory from "@/abi/FFactory.json";
import Bonding from "@/abi/Bonding.json";
import TokenSwapRouter from "@/abi/TokenSwapRouter.json";
import uniswapRouter from "@uniswap/v2-periphery/build/IUniswapV2Router02.json";
import ERC20 from "@uniswap/v2-periphery/build/ERC20.json";
import { ENVS } from "@/configuration";
import { TokenInput } from "@/components/swap/TokenInput";
import { GradientButton } from "@/components/ui/button";
import toast from "react-hot-toast";
import { IModel } from "@/lib/interface";
import { usePriceHistoryUpdate } from "@/hooks/usePriceHistoryUpdate";
import { useBalances } from "@/contexts/BalanceContext";
import { ConnectWalletButton } from "../ConnectWalletButton";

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
  const [fromAmount, setFromAmount] = useState<string>("");
  const [toAmount, setToAmount] = useState<string>("");
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [usdEquivalent, setUsdEquivalent] = useState("0.00");
  const [outputUsdEquivalent, setOutputUsdEquivalent] = useState("0.00");
  const [modelBalance, setModelBalance] = useState("0");
  const [wethPrice, setWethPrice] = useState(0);
  const [pacaPrice, setPacaPrice] = useState(0);
  const { balances, getBalance, refresh } = useBalances();
  const [isCalculatingOutput, setIsCalculatingOutput] = useState(false);
  const [lastValidOutput, setLastValidOutput] = useState<string>("");
  const [retryTimeout, setRetryTimeout] = useState<NodeJS.Timeout | null>(null);

  const getModelBalance = useCallback(async () => {
    if (isGraduated && agentTokenAddress) {
      getBalance(agentTokenAddress).then(setModelBalance);
    } else if (!isGraduated && tokenAddress) {
      getBalance(tokenAddress).then(setModelBalance);
    }
  }, [isGraduated, agentTokenAddress, tokenAddress, getBalance]);

  useEffect(() => {
    getModelBalance();
  }, [getModelBalance]);

  const tokens: TokenDetails = useMemo(
    () => ({
      PACA: {
        icon: "/alpaca.png",
        price: pacaPrice,
        decimals: 18,
        address: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
        balance: balances.PACA,
      },
      USDC: {
        icon: "/usdc.png",
        price: 1,
        decimals: 6,
        address: ENVS.USDC_CONTRACT_ADDRESS as Address,
        balance: balances.USDC,
      },
      WETH: {
        icon: "/weth.png",
        price: wethPrice, // see next suggestion
        decimals: 18,
        address: ENVS.WETH_CONTRACT_ADDRESS as Address,
        balance: balances.WETH,
      },
    }),
    [balances, wethPrice, pacaPrice]
  );

  useEffect(() => {
    const fetchEthPrice = async () => {
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
        );
        const data = await res.json();
        setWethPrice(data["ethereum"].usd);
      } catch (err) {
        console.error("Error fetching ETH price:", err);
      }
    };
    const fetchPacaPrice = async () => {
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=paca-ai&vs_currencies=usd"
        );
        const data = await res.json();
        setPacaPrice(data["paca-ai"].usd);
      } catch (err) {
        console.error("Error fetching PACA price:", err);
      }
    };
    fetchEthPrice();
    fetchPacaPrice();
  }, []);

  // Calculate output amount based on known prices
  const calculateOutputAmount = useCallback(
    async (inputAmountString: string, retryCount = 0) => {
      if (
        !inputAmountString ||
        isNaN(Number(inputAmountString)) ||
        !tokenAddress
      ) {
        setToAmount("0");
        setIsCalculatingOutput(false);
        return;
      }

      // Set loading state
      setIsCalculatingOutput(true);

      let inputAmount = parseFloat(inputAmountString);

      try {
        if (!isGraduated) {
          // Convert input amount to PACA when buying with USDC or WETH
          if (isBuyMode && selectedToken !== "PACA") {
            inputAmount *= tokens[selectedToken].price / pacaPrice;
          }

          // Fetch buy tax fee from factory
          const fee = (await readContract(config, {
            address: ENVS.FACTORY_CONTRACT_ADDRESS as Address,
            abi: FFactory.abi as Abi,
            functionName: "buyTax",
          })) as bigint;

          const txFee =
            (fee * parseUnits(inputAmount.toString(), tokens.PACA.decimals)) /
            toBigInt(100);

          // Prepare arguments for FRouter
          const args = isBuyMode
            ? [
                tokenAddress,
                ENVS.PACAAI_CONTRACT_ADDRESS,
                parseUnits(inputAmount.toString(), tokens.PACA.decimals) -
                  txFee,
              ]
            : [
                tokenAddress,
                zeroAddress,
                parseUnits(inputAmount.toString(), tokens.PACA.decimals),
              ];

          const outputAmount = (await readContract(config, {
            address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: args,
          })) as bigint;

          let outputAmountNumber = parseFloat(formatUnits(outputAmount, 18));

          // Convert PACA to selected token when selling
          if (!isBuyMode && selectedToken !== "PACA") {
            outputAmountNumber *= pacaPrice / tokens[selectedToken].price;
          }

          const outputString = outputAmountNumber.toString();
          setToAmount(outputString);
          setLastValidOutput(outputString);
          setIsCalculatingOutput(false);
        } else {
          let path = [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];
          if (selectedToken === "WETH") {
            path.push(tokens.WETH.address);
          } else if (selectedToken === "USDC") {
            path.push(tokens.WETH.address, tokens.USDC.address);
          }

          if (isBuyMode) {
            path.reverse();
          }

          // Fetch output amount from UniswapV2 router
          const outputAmounts = (await readContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: [
              isBuyMode
                ? parseUnits(
                    inputAmount.toString(),
                    tokens[selectedToken].decimals
                  )
                : parseUnits(inputAmount.toString(), 18),
              path,
            ],
          })) as bigint[];

          const outputAmount = outputAmounts[outputAmounts.length - 1];
          const outputString = formatUnits(
            outputAmount,
            isBuyMode ? 18 : tokens[selectedToken].decimals
          );
          setToAmount(outputString);
          setLastValidOutput(outputString);
          setIsCalculatingOutput(false);
        }
      } catch (error) {
        console.error("Error calculating output amount:", error);
        
        // Retry logic with exponential backoff
        if (retryCount < 3) {
          const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.log(`Retrying calculation in ${delay}ms (attempt ${retryCount + 1}/3)`);
          
          const timeout = setTimeout(() => {
            calculateOutputAmount(inputAmountString, retryCount + 1);
          }, delay);
          
          setRetryTimeout(timeout);
        } else {
          // All retries failed, fallback to last valid output
          console.log("All retries failed, using last valid output");
          setToAmount(lastValidOutput || "0");
          setIsCalculatingOutput(false);
        }
      }
    },
    [tokenAddress, isBuyMode, isGraduated, agentTokenAddress, selectedToken, lastValidOutput]
  );

  const debouncedCalculate = useMemo(
    () => debounce(calculateOutputAmount, 500),
    [calculateOutputAmount]
  );

  // Trigger calculation when fromAmount changes
  useEffect(() => {
    if (fromAmount) {
      debouncedCalculate(fromAmount);
    } else {
      setToAmount("0");
    }
  }, [fromAmount, debouncedCalculate]);

  // Cleanup retry timeout on unmount
  useEffect(() => {
    return () => {
      if (retryTimeout) {
        clearTimeout(retryTimeout);
      }
    };
  }, [retryTimeout]);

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

  useEffect(() => {
    // Calculate new values
    let newUsdEquivalent = "0.00";
    let newOutputUsdEquivalent = "0.00";
    if (fromAmount) {
      const targetToken = isBuyMode ? selectedToken : "MODEL";
      newUsdEquivalent = calculateUsdValue(fromAmount, targetToken);
    }
    if (toAmount) {
      const targetToken = isBuyMode ? "MODEL" : selectedToken;
      newOutputUsdEquivalent = calculateUsdValue(toAmount, targetToken);
    }
    // Only update state if value changed
    setUsdEquivalent((prev) =>
      prev !== newUsdEquivalent ? newUsdEquivalent : prev
    );
    setOutputUsdEquivalent((prev) =>
      prev !== newOutputUsdEquivalent ? newOutputUsdEquivalent : prev
    );
  }, [fromAmount, toAmount, selectedToken, isBuyMode, calculateUsdValue]);

  // Helper to format to 2 decimals, rounding down
  const formatToTwoDecimals = (value: string | number) => {
    const num = Math.floor(Number(value) * 100) / 100;
    return num.toFixed(2);
  };

  const handlePercentageClick = (percentage: number) => {
    const maxAmount = isBuyMode ? tokens[selectedToken].balance : modelBalance;
    const rawAmount = Number(maxAmount) * percentage;
    // Always round down to 2 decimals for all percentages
    const amount = formatToTwoDecimals(rawAmount);
    setFromAmount(amount);
    calculateOutputAmount(amount);
  };

  // Allow user to type freely, but always round/truncate to 2 decimals when updating state
  const handleInputChange = (value: string) => {
    // Allow empty string for clearing
    if (value === "") {
      setFromAmount("");
      calculateOutputAmount("");
      return;
    }
    // Only allow numbers
    if (!/^\d*(\.\d*)?$/.test(value)) return;
    // Truncate to 2 decimals for state and output
    const [whole, decimals] = value.split(".");
    let truncated = value;
    if (decimals && decimals.length > 2) {
      truncated = `${whole}.${decimals.slice(0, 2)}`;
    }
    setFromAmount(truncated);
    calculateOutputAmount(truncated);
  };

  const { updatePriceHistory } = usePriceHistoryUpdate(tokenAddress);

  const percentOfBigInt = (value: bigint, percent: number): bigint => {
    return (value * BigInt(percent)) / BigInt(100);
  };

  const ensureAllowance = async ({
    token,
    spender,
    amount,
  }: {
    token: string;
    spender: string;
    amount: bigint;
  }): Promise<boolean> => {
    const currentAllowance = (await readContract(config, {
      address: token as Address,
      abi: ERC20.abi as Abi,
      functionName: "allowance",
      args: [userAddress as Address, spender],
    })) as bigint;

    if (currentAllowance >= amount) return true;

    setIsApproving(true);
    toast.loading("Approving tokens...", { id: "approve" });

    try {
      const approveTx = await writeContract(config, {
        address: token as Address,
        abi: ERC20.abi as Abi,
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
      let path = [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];
      if (selectedToken === "WETH") {
        path.push(tokens.WETH.address);
      } else if (selectedToken === "USDC") {
        path.push(tokens.WETH.address, tokens.USDC.address);
      }

      if (isBuyMode) {
        path.reverse();
      }

      const tx = isGraduated
        ? await writeContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouter.abi as Abi,
            functionName:
              "swapExactTokensForTokensSupportingFeeOnTransferTokens",
            args: [
              amountIn,
              amountOutMin ?? BigInt(0),
              path,
              userAddress,
              Math.floor(Date.now() / 1000) + 60 * 20,
            ],
          })
        : selectedToken === "PACA"
          ? await writeContract(config, {
              address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
              abi: Bonding.abi as Abi,
              functionName: isBuyMode ? "buy" : "sell",
              args: [amountIn, tokenAddress as Address],
            })
          : await writeContract(config, {
              address: ENVS.TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS as Address,
              abi: TokenSwapRouter.abi as Abi,
              functionName: isBuyMode
                ? "buyBondingTokenWithERC20Token"
                : "sellBondingTokenForERC20Token",
              args: isBuyMode
                ? [
                    tokenAddress as Address,
                    tokens[selectedToken].address,
                    amountIn,
                    0,
                    userAddress,
                  ]
                : [
                    tokenAddress as Address,
                    amountIn,
                    tokens[selectedToken].address,
                    0,
                    userAddress,
                  ],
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

    const amountInBigInt = parseUnits(
      fromAmount,
      isBuyMode ? tokens[selectedToken].decimals : 18
    );

    const tokenToApprove = isBuyMode
      ? tokens[selectedToken].address
      : (isGraduated ? agentTokenAddress : tokenAddress)!;

    const spender = isGraduated
      ? ENVS.UNISWAP_ROUTER_ADDRESS
      : selectedToken === "PACA"
        ? ENVS.ROUTER_CONTRACT_ADDRESS
        : ENVS.TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS;

    const approvalSuccess = await ensureAllowance({
      token: tokenToApprove,
      spender,
      amount: amountInBigInt,
    });

    if (!approvalSuccess) return;

    try {
      const amountOutMin = isGraduated
        ? percentOfBigInt(
            parseUnits(
              toAmount,
              isBuyMode ? 18 : tokens[selectedToken].decimals
            ),
            95
          ) // 5% slippage buffer
        : undefined;

      await performSwap({
        amountIn: amountInBigInt,
        amountOutMin,
      });

      await getModelBalance();
      await refresh();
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
    getBalance,
    getModelBalance,
    refresh,
    updatePriceHistory,
  ]);

  return (
    <div
      className={`flex flex-col w-full bg-[#0B0B0B] border-[3px] border-[#484848] rounded-lg p-5 lg:p-8 gap-5 backdrop-blur-xl`}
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
            modelBalance={modelBalance}
            tokenBalances={balances}
            inputValue={fromAmount}
            onInputChange={handleInputChange}
            inputDisabled={isApproving || isSwapping}
            usdEquivalent={usdEquivalent}
            handlePercentageClick={handlePercentageClick}
            onTokenSelect={setSelectedToken}
          />

          {/* Swap Icon */}
          <div
            className="relative h-8 md:h-10 -my-6 w-full flex items-center justify-center cursor-pointer"
            onClick={() => {
              setIsBuyMode(!isBuyMode);
              setFromAmount("");
              setToAmount("");
              setUsdEquivalent("0.00");
              setOutputUsdEquivalent("0.00");
            }}
          >
            <img
              src="/swap.svg"
              alt="Swap"
              className={`w-12 h-12 transition-transform duration-300 ${
                isBuyMode ? "rotate-0" : "rotate-180"
              }`}
            />
          </div>

          {/* To Token */}
          <TokenInput
            isBuyMode={isBuyMode}
            isFromToken={false}
            selectedToken={selectedToken}
            tokens={tokens}
            modelData={modelData}
            ticker={ticker}
            modelBalance={modelBalance}
            tokenBalances={balances}
            inputValue={toAmount}
            inputDisabled={true}
            usdEquivalent={outputUsdEquivalent}
            onTokenSelect={setSelectedToken}
            isLoading={isCalculatingOutput}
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
            <ConnectWalletButton />
          )}
        </div>
      </div>
    </div>
  );
};

export default SwapInterface;
