export interface Bar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SymbolInfo {
  symbol: string;
  ticker: string;
  name: string;
  description: string;
  type: string;
  session: string;
  exchange: string;
  listed_exchange: string;
  timezone: string;
  minmov: number;
  pricescale: number;
  has_intraday: boolean;
  has_daily: boolean;
  has_weekly_and_monthly: boolean;
  supported_resolutions: string[];
  currency_code: string;
  original_currency_code: string;
  data_status: string;
  intraday_multipliers?: string[];
  has_empty_bars?: boolean;
  volume_precision?: number;
}

export interface UdfConfiguration {
  supported_resolutions: string[];
  supports_marks: boolean;
  supports_time: boolean;
  supports_timescale_marks: boolean;
  has_intraday?: boolean;
  intraday_multipliers?: string[];
  has_daily?: boolean;
  has_weekly_and_monthly?: boolean;
  exchanges: {
    value: string;
    name: string;
    desc: string;
  }[];
  symbols_types: {
    value: string;
    name: string;
  }[];
}

export interface UdfSearchResponse {
  symbol: string;
  full_name: string;
  description: string;
  exchange: string;
  ticker: string;
  type: string;
}

export interface UdfHistoryResponse {
  s: string;  // Status ('ok' or 'error' or 'no_data')
  errmsg?: string;
  t?: number[];  // Times
  o?: number[];  // Open
  h?: number[];  // High
  l?: number[];  // Low
  c?: number[];  // Close
  v?: number[];  // Volume
} 