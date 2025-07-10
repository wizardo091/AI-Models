/**
 * Format a number with K, M, B suffixes (e.g., 1,234,567 => 1.23M)
 */
export function formatCurrency(
  value: string | number,
  decimals: number = 2
): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num) || num === null) return "$0";
  if (num >= 1_000_000_000)
    return `${(num / 1_000_000_000).toFixed(decimals)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(decimals)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(decimals)}K`;
  return num.toFixed(decimals);
}

/**
 * Formats very small numbers (e.g. 0.00000007213) into a compact representation
 * Used for token prices with many leading zeros after the decimal.
 */
export function formatSmallNumber(
  value: number,
  maxSuffixLength = 6
): {
  prefix: string;
  subscript?: string;
  suffix?: string;
} {
  if (value === undefined || value === null || isNaN(value)) {
    return { prefix: "0" };
  }

  const str = value.toFixed(20).replace(/\.?0+$/, "");
  const parts = str.split(".");

  if (parts[0] === "0" && parts[1]) {
    const match = parts[1].match(/^(0+)([1-9]\d*)$/);
    // Only subscript if >3 leading zeros
    if (match && match[1].length > 3) {
      return {
        prefix: "0.0",
        subscript: String(match[1].length),
        suffix: match[2].slice(0, maxSuffixLength - 1),
      };
    }
    // Else just return full number truncated
    return {
      prefix: `${parts[0]}.${parts[1].slice(0, maxSuffixLength)}`,
    };
  }
  // For normal numbers: use precision-based fallback
  return {
    prefix: value.toPrecision(maxSuffixLength).replace(/\.?0+$/, ""),
  };
}

export function parseCurrency(marketCapStr: string): number {
  if (!marketCapStr || typeof marketCapStr !== "string") return 0;

  // Remove the dollar sign and any whitespace
  const cleanStr = marketCapStr.replace(/[$,]/g, "").trim();

  // Handle different suffixes
  const multipliers: { [key: string]: number } = {
    K: 1000,
    M: 1000000,
    B: 1000000000,
    T: 1000000000000,
  };

  // Check if the string ends with a suffix
  const suffix = cleanStr.slice(-1).toUpperCase();
  if (multipliers[suffix]) {
    const numberPart = parseFloat(cleanStr.slice(0, -1));
    return numberPart * multipliers[suffix];
  }

  // If no suffix, just parse as a regular number
  return parseFloat(cleanStr) || 0;
}
