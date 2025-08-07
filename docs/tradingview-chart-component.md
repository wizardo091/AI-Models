# TradingView Chart Component Documentation

## Overview

The `TradingViewChart` component is a React-based wrapper around the TradingView Charting Library that provides interactive price charts for cryptocurrency tokens. It integrates with the Alpaca Network's price history API to display real-time and historical price data.

## Component Location

```
web/components/TradingViewChart.tsx
```

## Props Interface

```typescript
interface TradingViewChartProps {
  tokenAddress: string; // Ethereum contract address of the token
  tokenSymbol: string; // Trading symbol (e.g., "MISTRAL", "LLAMA")
  tokenName: string; // Display name of the token
}
```

## Features

### Supported Time Resolutions

- **Intraday**: 1m, 5m, 15m, 30m, 1h, 4h
- **Daily**: 1D
- **Weekly**: 1W
- **Monthly**: 1M

### Chart Features

- **Dark Theme**: Optimized for dark UI environments
- **Local Timezone**: Automatically detects and uses user's local timezone
- **Interactive Tools**: Full TradingView charting tools and indicators
- **Real-time Data**: Fetches price data from the backend API
- **Responsive Design**: Adapts to container size changes

## Implementation Details

### Dependencies

```typescript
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
```

### Key Configuration

#### Widget Options

```typescript
const widgetOptions: ChartingLibraryWidgetOptions = {
  autosize: true, // Responsive sizing
  container: chartContainerRef.current,
  symbol: props.tokenSymbol,
  interval: "60" as ResolutionString, // Default 1-hour interval
  theme: "dark", // Dark theme
  locale: "en" as LanguageCode,
  library_path: "/static/charting_library/",
  timezone: localTimezone as any,
  datafeed: {
    /* Data feed configuration */
  },
};
```

#### Data Feed Configuration

The component implements a custom data feed that connects to the backend API:

1. **onReady**: Initializes the chart with supported features
2. **resolveSymbol**: Provides symbol metadata
3. **getBars**: Fetches historical price data
4. **subscribeBars**: Handles real-time updates (currently disabled)
5. **unsubscribeBars**: Cleans up subscriptions

### Data Fetching

The component fetches price data from the backend API endpoint:

```typescript
const response = await axios.get(`${ENVS.API_URL}/udf/history`, {
  params: {
    tokenAddress: props.tokenAddress,
    resolution: resolution,
    from: periodParams.from,
    to: periodParams.to,
  },
});
```

## Usage Example

```tsx
import TradingViewChart from "@/components/TradingViewChart";

function TokenPage({ tokenData }) {
  return (
    <div className="w-full h-[600px]">
      <TradingViewChart
        tokenAddress="0x1234567890abcdef..."
        tokenSymbol="MISTRAL"
        tokenName="Mistral AI Token"
      />
    </div>
  );
}
```

## Integration Points

### Backend API

- **Endpoint**: `/api/udf/history`
- **Method**: GET
- **Parameters**: `tokenAddress`, `resolution`, `from`, `to`
- **Response**: TradingView UDF format with OHLCV data

### Environment Configuration

- **API_URL**: Base URL for backend API calls
- **Charting Library**: Located at `/public/static/charting_library/`

## Error Handling

The component includes comprehensive error handling:

1. **API Errors**: Displays error messages when data fetching fails
2. **Missing Data**: Shows "no data" state when no price history is available
3. **Invalid Symbols**: Handles unknown token symbols gracefully
4. **Network Issues**: Provides fallback behavior for connectivity problems

## Performance Considerations

### Optimization Features

- **Lazy Loading**: Chart library is loaded dynamically
- **Caching**: Backend implements price data caching
- **Debounced Requests**: Prevents excessive API calls
- **Memory Management**: Proper cleanup on component unmount

### Memory Usage

- Chart widget is properly disposed when component unmounts
- No memory leaks from event listeners or subscriptions

## Styling

The component uses Tailwind CSS classes for styling:

```tsx
return (
  <div className="w-full h-full">
    <div ref={chartContainerRef} className="w-full h-full" />
  </div>
);
```

## Browser Compatibility

- **Modern Browsers**: Chrome, Firefox, Safari, Edge
- **Mobile Support**: Responsive design for mobile devices
- **JavaScript**: Requires ES6+ support

## Troubleshooting

### Common Issues

1. **Chart Not Loading**

   - Check if TradingView library files are accessible
   - Verify API endpoint is responding
   - Check browser console for errors

2. **No Data Displayed**

   - Verify token address is valid
   - Check if price history exists for the token
   - Ensure API is returning data in correct format

3. **Performance Issues**
   - Monitor API response times
   - Check for excessive API calls
   - Verify caching is working properly

### Debug Mode

Enable debug mode by uncommenting the debug option:

```typescript
// debug: true,
```

## Security Considerations

- **API Rate Limiting**: Backend implements rate limiting
- **Input Validation**: Token addresses are validated
- **CORS**: Proper CORS configuration for API calls
- **XSS Protection**: TradingView library handles XSS protection

## Future Enhancements

1. **Real-time Updates**: Implement WebSocket connections for live data
2. **Additional Indicators**: Add more technical analysis tools
3. **Custom Themes**: Support for light theme and custom styling
4. **Mobile Optimization**: Enhanced mobile chart experience
5. **Export Features**: Add chart export capabilities
