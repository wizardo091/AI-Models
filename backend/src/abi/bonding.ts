import { ethers, BigNumber } from "ethers";

/**
 * TokenInfo structure returned by the Bonding contract
 */
export interface ContractTokenInfo {
  creator: string;
  token: string;
  agentToken: string;
  pair: string;
  data: {
    token: string;
    name: string;
    _name: string;
    ticker: string;
    supply: BigNumber;
    price: BigNumber;
    marketCap: BigNumber;
    liquidity: BigNumber;
    volume: BigNumber;
    volume24H: BigNumber;
    prevPrice: BigNumber;
    lastUpdated: BigNumber;
  };
  description: string;
  cores: number[];
  image: string;
  twitter: string;
  telegram: string;
  youtube: string;
  website: string;
  trading: boolean;
  tradingOnUniswap: boolean;
  launchTimestamp: BigNumber;
}

/**
 * Calculate price based on bonding curve formula
 * In the bonding curve, price = supply / liquidity
 *
 * @param supply The token supply
 * @param liquidity The liquidity amount
 * @returns The calculated price
 */
export function calculatePrice(
  supply: BigNumber,
  liquidity: BigNumber
): number {
  if (liquidity.isZero() || supply.isZero()) {
    return 0;
  }

  try {
    return parseFloat(ethers.utils.formatEther(supply.div(liquidity)));
  } catch (error) {
    console.error("Error calculating price:", error);
    return 0;
  }
}

/**
 * Calculate new price after a buy event
 *
 * @param currentSupply Current token supply
 * @param currentLiquidity Current liquidity
 * @param amountIn Amount of asset tokens being added
 * @returns The new price
 */
export function calculateBuyPrice(
  currentSupply: BigNumber,
  currentLiquidity: BigNumber,
  amountIn: BigNumber
): number {
  // For buys:
  // - Supply increases
  // - Liquidity increases
  // - Price = newSupply / newLiquidity
  const newSupply = currentSupply.add(amountIn);
  const newLiquidity = currentLiquidity.add(amountIn);
  return calculatePrice(newSupply, newLiquidity);
}

/**
 * Calculate new price after a sell event
 *
 * @param currentSupply Current token supply
 * @param currentLiquidity Current liquidity
 * @param amountOut Amount of asset tokens being removed
 * @returns The new price
 */
export function calculateSellPrice(
  currentSupply: BigNumber,
  currentLiquidity: BigNumber,
  amountOut: BigNumber
): number {
  // For sells:
  // - Supply decreases
  // - Liquidity decreases
  // - Price = newSupply / newLiquidity
  const newSupply = currentSupply.sub(amountOut);
  const newLiquidity = currentLiquidity.sub(amountOut);
  return calculatePrice(newSupply, newLiquidity);
}
