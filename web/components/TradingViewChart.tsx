"use client";

import { useEffect, useRef } from 'react';

let tvScriptLoadingPromise: Promise<void>;

export default function TradingViewChart() {
  const onLoadScriptRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onLoadScriptRef.current = createWidget;

    if (!tvScriptLoadingPromise) {
      tvScriptLoadingPromise = new Promise((resolve) => {
        const script = document.createElement('script');
        script.id = 'tradingview-widget-loading-script';
        script.src = 'https://s3.tradingview.com/tv.js';
        script.type = 'text/javascript';
        script.onload = resolve as () => void;

        document.head.appendChild(script);
      });
    }

    tvScriptLoadingPromise.then(() => onLoadScriptRef.current && onLoadScriptRef.current());

    return () => {
      onLoadScriptRef.current = null;
    };
  }, []);

  function createWidget() {
    if (document.getElementById('tradingview_chart') && 'TradingView' in window) {
      new (window as any).TradingView.widget({
        autosize: true,
        // Using Base Sepolia custom token address
        symbol: "BASESCAN:0xB6B9fb37711de71BE13C7C108ca0dE1424eE4942",
        interval: "240", // 4 hour timeframe
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        toolbar: true,
        enable_publishing: false,
        withdateranges: true,
        hide_side_toolbar: false,
        allow_symbol_change: true,
        container_id: "tradingview_chart",
        hide_volume: false,
        details: true,
        show_popup_button: true,
        popup_width: "1000",
        popup_height: "650",
        disabled_features: [
          "header_symbol_search",
          "header_saveload",
          "header_screenshot",
        ],
        enabled_features: [
          "create_volume_indicator_by_default",
          "use_localstorage_for_settings",
          "save_chart_properties_to_local_storage",
          "side_toolbar_in_fullscreen_mode",
          "show_symbol_logos",
          "symbol_info",
          "symbol_search_hot_key",
          "market_status",
        ],
        overrides: {
          "mainSeriesProperties.candleStyle.upColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.downColor": "#FF5C5C",
          "mainSeriesProperties.candleStyle.borderUpColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.borderDownColor": "#FF5C5C",
          "mainSeriesProperties.candleStyle.wickUpColor": "#6FCFB2",
          "mainSeriesProperties.candleStyle.wickDownColor": "#FF5C5C",
          "paneProperties.background": "rgba(0, 0, 0, 0.2)",
          "paneProperties.backgroundType": "solid",
          "paneProperties.vertGridProperties.color": "rgba(255, 255, 255, 0.1)",
          "paneProperties.horzGridProperties.color": "rgba(255, 255, 255, 0.1)",
          "scalesProperties.backgroundColor": "rgba(0, 0, 0, 0.2)",
          "scalesProperties.lineColor": "rgba(255, 255, 255, 0.1)",
          "scalesProperties.textColor": "rgba(255, 255, 255, 0.7)",
          "mainSeriesProperties.priceLineColor": "#6FCFB2",
        },
        studies_overrides: {
          "volume.volume.color.0": "rgba(255, 92, 92, 0.6)",
          "volume.volume.color.1": "rgba(111, 207, 178, 0.6)",
        },
        // Custom datafeed configuration for Base Sepolia token
        datafeed: {
          type: "udf",
          baseUrl: "https://api.basescan.org/api",
          apiKey: process.env.NEXT_PUBLIC_BASESCAN_API_KEY,
          tokenAddress: "0xB6B9fb37711de71BE13C7C108ca0dE1424eE4942",
          network: "base-sepolia",
        }
      });
    }
  }

  useEffect(() => {
    // Add custom CSS for transparency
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
    <div className="w-full h-[500px] rounded-lg overflow-hidden">
      <div
        id="tradingview_chart"
        className="w-full h-full"
      />
    </div>
  );
} 