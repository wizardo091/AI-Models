"use client";

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    TradingView: any;
  }
}

export default function TradingViewChart() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;

    const config = {
      autosize: true,
      symbol: "PACA",
      interval: "60",
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      enable_publishing: false,
      gridColor: "rgba(255, 255, 255, 0.06)",
      allow_symbol_change: true,
      calendar: true,
      support_host: "https://www.tradingview.com",
      container_id: "tradingview_chart",
      hide_volume: false,
      backgroundColor: "rgba(0, 0, 0, 0.2)",
      show_popup_button: true,
      withdateranges: true,
      save_image: false,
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
      disabled_features: [
        "header_symbol_search",
        "header_saveload"
      ],
      studies: [
        "Volume@tv-basicstudies"
      ],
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
      custom_css_url: "./tradingview-chart.css",
      // UDF datafeed configuration
      datafeed: {
        type: "UDF",
        baseUrl: process.env.NEXT_PUBLIC_API_URL + "/api/udf",
        supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
        supports_time: true,
        supports_marks: false,
        supports_timescale_marks: false,
        has_intraday: true,
        has_daily: true,
        has_weekly_and_monthly: true,
        intraday_multipliers: ["1", "5", "15", "30", "60", "240"],
        format: "json",
        exchanges: [
          {
            value: "ALPACA",
            name: "Alpaca Network",
            desc: "Alpaca Network DEX"
          }
        ],
        symbols_types: [
          {
            name: "crypto",
            value: "crypto"
          }
        ]
      }
    };

    script.innerHTML = JSON.stringify(config);
    container.current.appendChild(script);

    return () => {
      if (container.current && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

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