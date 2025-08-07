# TradingView Integration Documentation

This directory contains comprehensive documentation for the TradingView chart integration in the Alpaca Network project.

## Documentation Index

### 📊 [TradingView Chart Component](./tradingview-chart-component.md)

Complete documentation for the React-based TradingView chart component, including:

- Component props and interface
- Features and capabilities
- Implementation details
- Usage examples
- Performance considerations
- Troubleshooting guide

### 🔗 [Price History Endpoint](./price-history-endpoint.md)

Detailed API documentation for the price history endpoint, covering:

- Request/response formats
- Supported parameters and resolutions
- Data sources and caching strategy
- Error handling
- Integration examples
- Performance optimization

## Quick Start

### Using the TradingView Chart Component

```tsx
import TradingViewChart from "@/components/TradingViewChart";

<TradingViewChart
  tokenAddress="0x1234567890abcdef..."
  tokenSymbol="MISTRAL"
  tokenName="Mistral AI Token"
/>;
```

### Making API Calls to Price History Endpoint

```bash
GET /api/tradingview/history?tokenAddress=0x1234567890abcdef&from=1640995200&to=1641081600&resolution=60
```

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API    │    │   Data Sources  │
│                 │    │                  │    │                 │
│ TradingView     │◄──►│ Price History    │◄──►│ MongoDB Cache   │
│ Chart Component │    │ Endpoint         │    │                 │
│                 │    │                  │    │                 │
│ React/Next.js   │    │ Express/Node.js  │    │ Virtual Token   │
│                 │    │                  │    │ Generation      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Key Features

- **Interactive Charts**: Full TradingView charting library integration
- **Real-time Data**: Live price updates and historical data
- **Multiple Resolutions**: Support for 1m to 1M timeframes
- **Caching**: Efficient data caching and retrieval
- **Error Handling**: Comprehensive error handling and fallbacks
- **Performance**: Optimized for high-frequency trading data

## Support

For technical support or questions about the TradingView integration:

1. Check the troubleshooting sections in each document
2. Review the implementation examples
3. Monitor the application logs for error details
4. Verify API endpoint health using `/api/tradingview/health`

## Contributing

When contributing to the TradingView integration:

1. Follow the existing code patterns and documentation style
2. Update relevant documentation when making changes
3. Test thoroughly with different token types and timeframes
4. Ensure backward compatibility with existing implementations
