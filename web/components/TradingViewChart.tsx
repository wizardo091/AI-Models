"use client";

import { useEffect, useRef } from 'react';
import { ENVS } from '@/configuration';

declare global {
  interface Window {
    TradingView: any;
  }
}

interface TradingViewChartProps {
  tokenAddress: string;
  tokenSymbol?: string;
}

export default function TradingViewChart({ tokenAddress, tokenSymbol = 'UNKNOWN' }: TradingViewChartProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.type = 'text/javascript';
    script.async = true;

    script.onload = () => {
      if (typeof window.TradingView !== 'undefined') {
        new window.TradingView.widget({
          autosize: true,
          symbol: `ALPACA:${tokenSymbol}`,
          interval: "60",
          timezone: "Etc/UTC",
          theme: "dark",
          style: "1",
          locale: "en",
          enable_publishing: false,
          gridColor: "rgba(255, 255, 255, 0.06)",
          allow_symbol_change: true,
          container_id: "tradingview_chart",
          hide_volume: false,
          backgroundColor: "rgba(0, 0, 0, 0.2)",
          library_path: '/charting_library/',
          custom_css_url: "./tradingview-chart.css",
          datafeed: {
            onReady: (callback: any) => {
              callback({
                supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
                supports_time: true,
                supports_marks: false,
                supports_timescale_marks: false,
              });
            },
            searchSymbols: () => {},
            resolveSymbol: (symbolName: string, onSymbolResolvedCallback: any) => {
              onSymbolResolvedCallback({
                name: symbolName,
                full_name: symbolName,
                description: tokenSymbol,
                type: "crypto",
                session: "24x7",
                timezone: "Etc/UTC",
                minmov: 1,
                pricescale: 100000000,
                has_intraday: true,
                has_daily: true,
                has_weekly_and_monthly: true,
                supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
                volume_precision: 8,
                data_status: "streaming",
              });
            },
            getBars: async (symbolInfo: any, resolution: string, from: number, to: number, onHistoryCallback: any) => {
              try {
                const response = await fetch(`${ENVS.API_URL}/chart/history?token=${tokenAddress}&resolution=${resolution}&from=${from}&to=${to}`);
                const data = await response.json();
                
                if (data.bars && data.bars.length) {
                  onHistoryCallback(data.bars, { noData: false });
                } else {
                  onHistoryCallback([], { noData: true });
                }
              } catch (error) {
                console.error('Error fetching bars:', error);
                onHistoryCallback([], { noData: true });
              }
            },
            subscribeBars: () => {},
            unsubscribeBars: () => {},
          },
        });
      }
    };

    container.current.appendChild(script);

    return () => {
      if (container.current && script.parentNode) {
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