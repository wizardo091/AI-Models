import { ENVS } from "@/configuration";
import {
  ChartingLibraryWidgetOptions,
  DatafeedErrorCallback,
  HistoryCallback,
  LanguageCode,
  LibrarySymbolInfo,
  OnReadyCallback,
  PeriodParams,
  ResolutionString,
  ResolveCallback,
  SearchSymbolsCallback,
  SubscribeBarsCallback,
  SymbolResolveExtension,
  widget,
} from "@/public/static/charting_library";
import axios from "axios";
import { useEffect, useRef } from "react";

interface TradingViewChartProps {
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
}

const SUPPORTED_RESOLUTIONS: ResolutionString[] = [
  "1" as ResolutionString,
  "5" as ResolutionString,
  "15" as ResolutionString,
  "30" as ResolutionString,
  "60" as ResolutionString,
  "240" as ResolutionString,
  "D" as ResolutionString,
  "W" as ResolutionString,
  "M" as ResolutionString,
];

export default function TradingViewChart(props: TradingViewChartProps) {
  const chartContainerRef =
    useRef<HTMLDivElement>() as React.MutableRefObject<HTMLInputElement>;

  // Detect user's local timezone
  const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    const widgetOptions: ChartingLibraryWidgetOptions = {
      autosize: true,
      container: chartContainerRef.current,
      symbol: props.tokenSymbol,
      interval: "60" as ResolutionString,
      theme: "dark",
      locale: "en" as LanguageCode,
      library_path: "/static/charting_library/",
      // debug: true,
      timezone: localTimezone as any, // Set timezone to local, cast to any to satisfy type
      datafeed: {
        onReady: (callback: OnReadyCallback) => {
          console.log("[onReady]: Method call");
          const configurationData = {
            supports_search: true,
            supports_group_request: false,
            supports_marks: true,
            supports_timescale_marks: true,
            supports_time: true,
            exchanges: [
              {
                value: "ALPACA",
                name: "Alpaca Network",
                desc: "Alpaca Network DEX",
              },
            ],
            symbols_types: [
              {
                value: "crypto",
                name: "Cryptocurrency",
              },
            ],
            supported_resolutions: SUPPORTED_RESOLUTIONS,
          };
          setTimeout(() => callback(configurationData));
        },
        searchSymbols: (
          userInput: string,
          exchange: string,
          symbolType: string,
          onResult: SearchSymbolsCallback
        ) => {
          console.log("[searchSymbols]: Method call");
        },
        resolveSymbol: (
          symbolName: string,
          onResolve: ResolveCallback,
          onError: DatafeedErrorCallback,
          extension?: SymbolResolveExtension
        ) => {
          console.log("[resolveSymbol]: Method call", symbolName);
          try {
            const symbolInfo: LibrarySymbolInfo = {
              ticker: props.tokenSymbol,
              name: props.tokenSymbol,
              description: `${props.tokenSymbol}/PACA`,
              type: "crypto",
              session: "24x7",
              timezone: localTimezone as any, // Set timezone to local, cast to any to satisfy type
              exchange: "ALPACA",
              minmov: 1,
              pricescale: 100000000,
              has_intraday: true,
              has_weekly_and_monthly: true,
              visible_plots_set: "ohlcv",
              supported_resolutions: SUPPORTED_RESOLUTIONS,
              volume_precision: 2,
              data_status: "streaming",
              listed_exchange: "ALPACA",
              format: "price",
              currency_code: "PACA",
              original_currency_code: "PACA",
            };
            setTimeout(() => onResolve(symbolInfo));
          } catch (err: any) {
            onError("unknown symbol");
          }
        },
        getBars: (
          symbolInfo: LibrarySymbolInfo,
          resolution: ResolutionString,
          periodParams: PeriodParams,
          onHistoryCallback: HistoryCallback,
          onErrorCallback: DatafeedErrorCallback
        ) => {
          setTimeout(async () => {
            try {
              // console.log(periodParams);

              const response = await axios.get(`${ENVS.API_URL}/udf/history`, {
                params: {
                  tokenAddress: props.tokenAddress,
                  resolution: resolution,
                  from: periodParams.from,
                  to: periodParams.to,
                },
              });

              const data = response.data;

              const bars = [];

              if (data && data.o && data.o.length) {
                for (let i = 0; i < data.o.length; i++) {
                  bars.push({
                    open: data.o[i],
                    high: data.h[i],
                    low: data.l[i],
                    close: data.c[i],
                    volume: data.v[i],
                    time: data.t[i] * 1000, // convert to ms if needed
                  });
                }

                onHistoryCallback(bars);
              } else {
                onHistoryCallback([], { noData: true });
              }
            } catch (err: any) {
              onErrorCallback(err.message);
            }
          }, 50);
        },
        subscribeBars: (
          symbolInfo: LibrarySymbolInfo,
          resolution: ResolutionString,
          onTick: SubscribeBarsCallback,
          listenerGuid: string,
          onResetCacheNeededCallback: () => void
        ) => {
          return;
        },
        unsubscribeBars: (listenerGuid: string) => {
          return;
        },
      },
    };

    const tvWidget = new widget(widgetOptions);

    return () => {
      tvWidget.remove();
    };
  }, [props]);

  return (
    <div className="w-full h-full">
      <div ref={chartContainerRef} className="w-full h-full" />
    </div>
  );
}
