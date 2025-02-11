"use client";

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    TradingView: any;
  }
}

interface LibrarySymbolInfo {
  name: string;
  full_name: string;
  description: string;
  type: string;
  session: string;
  timezone: string;
  exchange: string;
  minmov: number;
  pricescale: number;
  has_intraday: boolean;
  has_daily: boolean;
  has_weekly_and_monthly: boolean;
  supported_resolutions: string[];
  data_status: string;
}

interface PeriodParams {
  from: number;
  to: number;
  countBack: number;
  firstDataRequest: boolean;
}

interface Bar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface HistoryCallback {
  (bars: Bar[], meta: { noData: boolean }): void;
}

interface ErrorCallback {
  (error: Error): void;
}

interface OnReadyCallback {
  (configuration: { 
    supported_resolutions: string[];
    supports_time: boolean;
    supports_marks: boolean;
    supports_timescale_marks: boolean;
    supports_search: boolean;
    exchanges: { value: string; name: string; desc: string; }[];
  }): void;
}

interface ResolveCallback {
  (symbolInfo: LibrarySymbolInfo): void;
}

export default function TradingViewChart({ 
  tokenAddress, 
  tokenSymbol 
}: { 
  tokenAddress: string | undefined, 
  tokenSymbol: string | undefined 
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current || !tokenAddress || !tokenSymbol) return;

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.type = 'text/javascript';
    script.async = true;

    script.onload = () => {
      const widget = new window.TradingView.widget({
        autosize: true,
        symbol: tokenSymbol,
        interval: "1",
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        enable_publishing: false,
        gridColor: "rgba(255, 255, 255, 0.06)",
        allow_symbol_change: false,
        calendar: true,
        hide_volume: false,
        hide_side_toolbar: false,
        container_id: "tradingview_chart",
        library_path: "/charting_library/",
        custom_css_url: "./tradingview-chart.css",
        disabled_features: [
          "header_symbol_search",
          "header_saveload"
        ],
        enabled_features: [
          "use_localstorage_for_settings",
          "header_widget",
          "header_resolutions",
          "header_indicators",
          "header_settings",
          "timeframes_toolbar",
          "show_interval_dialog_on_key_press",
          "header_undo_redo",
          "header_fullscreen_button"
        ],
        charts_storage_url: 'https://saveload.tradingview.com',
        client_id: 'tradingview.com',
        user_id: 'public_user',
        time_frames: [
          { text: "1m", resolution: "1" },
          { text: "5m", resolution: "5" },
          { text: "15m", resolution: "15" },
          { text: "30m", resolution: "30" },
          { text: "1h", resolution: "60" },
          { text: "4h", resolution: "240" },
          { text: "1D", resolution: "D" },
          { text: "1W", resolution: "W" },
          { text: "1M", resolution: "M" }
        ],
        overrides: {
          "mainSeriesProperties.candleStyle.upColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.downColor": "#FF3B69",
          "mainSeriesProperties.candleStyle.borderUpColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.borderDownColor": "#FF3B69",
          "mainSeriesProperties.candleStyle.wickUpColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.wickDownColor": "#FF3B69"
        },
        studies_overrides: {
          "volume.volume.color.0": "#FF3B69",
          "volume.volume.color.1": "#6FCFB2"
        },
        datafeed: {
          onReady: (callback: OnReadyCallback) => {
            callback({
              supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
              supports_time: true,
              supports_marks: false,
              supports_timescale_marks: false,
              supports_search: true,
              exchanges: [{ value: "BASE", name: "Base Network", desc: "Base Network DEX" }]
            });
          },
          searchSymbols: () => {},
          resolveSymbol: (
            symbolName: string,
            onSymbolResolvedCallback: ResolveCallback,
            onResolveErrorCallback: ErrorCallback
          ) => {
            onSymbolResolvedCallback({
              name: symbolName,
              full_name: symbolName,
              description: `${symbolName}/PACA`,
              type: "crypto",
              session: "24x7",
              timezone: "Etc/UTC",
              exchange: "BASE",
              minmov: 1,
              pricescale: 1000000,
              has_intraday: true,
              has_daily: true,
              has_weekly_and_monthly: true,
              supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
              data_status: "streaming",
            });
          },
          getBars: async (
            symbolInfo: LibrarySymbolInfo,
            resolution: string,
            periodParams: PeriodParams,
            onHistoryCallback: HistoryCallback,
            onErrorCallback: ErrorCallback
          ) => {
            try {
              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/udf/history?symbol=${symbolInfo.name}&resolution=${resolution}&from=${periodParams.from}&to=${periodParams.to}`,
                {
                  headers: {
                    'X-Token-Address': tokenAddress
                  }
                }
              );
              const data = await response.json();
              if (data.s === 'ok' && Array.isArray(data.t)) {
                onHistoryCallback(
                  data.t.map((time: number, index: number) => ({
                    time: time * 1000,
                    open: data.o[index],
                    high: data.h[index],
                    low: data.l[index],
                    close: data.c[index],
                    volume: data.v[index]
                  })),
                  { noData: false }
                );
              } else {
                onHistoryCallback([], { noData: true });
              }
            } catch (error) {
              onErrorCallback(error instanceof Error ? error : new Error(String(error)));
            }
          },
          subscribeBars: () => {},
          unsubscribeBars: () => {}
        }
      });
    };

    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [tokenAddress, tokenSymbol]);

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .tv-chart-container,
      .chart-page,
      .chart-container,
      .layout__area--center {
        background: rgba(0, 0, 0, 0.2) !important;
      }
      .chart-container-border {
        background: transparent !important;
      }
      .group-wWM3zP_M- {
        background-color: rgba(0, 0, 0, 0.2) !important;
      }
      .chart-container {
        border: none !important;
      }
      .tv-floating-toolbar {
        background-color: rgba(0, 0, 0, 0.2) !important;
        border: 1px solid rgba(255, 255, 255, 0.1) !important;
      }
      .tv-symbol-price-quote {
        background-color: rgba(0, 0, 0, 0.2) !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, []);

  return (
    <div className="w-full h-[calc(100vh-400px)] min-h-[500px] rounded-lg overflow-hidden">
      <div
        id="tradingview_chart"
        ref={container}
        className="w-full h-full"
      />
    </div>
  );
} 