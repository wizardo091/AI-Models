import { ITokenInfo } from "./interface";

// Helper function to extract token data
export const extractTokenData = (
  tokenInfo: ITokenInfo,
  field: keyof ITokenInfo | keyof ITokenInfo["data"]
): string | undefined => {
  if (!tokenInfo) return undefined;

  const fieldMap: Record<
    string,
    number | { index: number; subfield?: string }
  > = {
    token: { index: 4, subfield: "token" },
    name: { index: 4, subfield: "name" },
    ticker: { index: 4, subfield: "ticker" },
    price: { index: 4, subfield: "price" },
    marketCap: { index: 4, subfield: "marketCap" },
    liquidity: { index: 4, subfield: "liquidity" },
    volume: { index: 4, subfield: "volume" },
    prevPrice: { index: 4, subfield: "prevPrice" },
    description: 5,
    image: 6,
    twitter: 7,
    telegram: 8,
    youtube: 9,
    website: 10,
  };

  const mapping = fieldMap[field];
  if (mapping !== undefined) {
    if (typeof mapping === "number") {
      return tokenInfo[mapping]?.toString();
    } else {
      const { index, subfield } = mapping;
      const data = tokenInfo[index];
      return subfield && typeof data === "object"
        ? data[subfield]?.toString()
        : undefined;
    }
  }
  return undefined;
};
