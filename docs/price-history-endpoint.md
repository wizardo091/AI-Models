# Price History Endpoint Documentation

## Overview

The Price History endpoint provides historical OHLCV (Open, High, Low, Close, Volume) data for cryptocurrency tokens in TradingView UDF (Universal Data Feed) format. This endpoint is designed to integrate seamlessly with TradingView charts and other financial data visualization tools.

## Endpoint Information

- **Base URL**: `/api/tradingview/history`
- **Method**: GET
- **Content-Type**: application/json
- **Rate Limiting**: Applied via middleware

## Request Parameters

| Parameter      | Type    | Required | Description                                 |
| -------------- | ------- | -------- | ------------------------------------------- |
| `tokenAddress` | string  | Yes      | Ethereum contract address of the token      |
| `from`         | integer | Yes      | Start timestamp in seconds (Unix timestamp) |
| `to`           | integer | Yes      | End timestamp in seconds (Unix timestamp)   |
| `resolution`   | string  | Yes      | Time resolution for the data                |

### Supported Resolutions

| Resolution | Description | Seconds |
| ---------- | ----------- | ------- |
| `1`        | 1 minute    | 60      |
| `5`        | 5 minutes   | 300     |
| `15`       | 15 minutes  | 900     |
| `30`       | 30 minutes  | 1800    |
| `60`       | 1 hour      | 3600    |
| `240`      | 4 hours     | 14400   |
| `D`        | 1 day       | 86400   |
| `W`        | 1 week      | 604800  |
| `M`        | 1 month     | 2592000 |

## Request Example

```bash
GET /api/tradingview/history?tokenAddress=0x1234567890abcdef&from=1640995200&to=1641081600&resolution=60
```

## Response Format

### Success Response (200)

```json
{
  "s": "ok",
  "t": [1640995200, 1640998800, 1641002400],
  "o": [1.25, 1.26, 1.24],
  "h": [1.28, 1.29, 1.27],
  "l": [1.23, 1.24, 1.22],
  "c": [1.26, 1.24, 1.25],
  "v": [1000, 1200, 1100]
}
```

### Error Response (200)

```json
{
  "s": "error",
  "errmsg": "Error message description"
}
```

### No Data Response (200)

```json
{
  "s": "no_data"
}
```

## Response Fields

| Field    | Type     | Description                                 |
| -------- | -------- | ------------------------------------------- |
| `s`      | string   | Status: "ok", "error", or "no_data"         |
| `t`      | number[] | Array of timestamps in seconds              |
| `o`      | number[] | Array of opening prices                     |
| `h`      | number[] | Array of high prices                        |
| `l`      | number[] | Array of low prices                         |
| `c`      | number[] | Array of closing prices                     |
| `v`      | number[] | Array of trading volumes                    |
| `errmsg` | string   | Error message (only present when s="error") |

## Implementation Details

### Controller Location

```
backend/src/controllers/tradingview.controller.ts
```

### Service Layer

```
backend/src/services/priceHistory.service.ts
```

### Route Definition

```
backend/src/routes/tradingview.routes.ts
```

### Key Methods

#### Controller Method

```typescript
public async getHistory(req: Request, res: Response) {
  const { from, to, resolution, tokenAddress } = req.query;

  // Parameter validation
  if (!from || !to || !resolution || !tokenAddress) {
    return res.status(200).json({
      s: "error",
      errmsg: "Missing required parameters"
    });
  }

  // Get price history from service
  const history = await priceHistoryService.getHistory(
    tokenAddress as string,
    parseInt(from as string),
    parseInt(to as string),
    resolution as string
  );

  return res.status(200).json(history);
}
```

#### Service Method

```typescript
public async getHistory(
  tokenAddress: string,
  fromTimestamp: number,
  toTimestamp: number,
  resolution: string
): Promise<UdfHistoryResponse> {
  // Implementation includes:
  // - Timestamp validation and clamping
  // - Cache lookup
  // - Data generation for missing periods
  // - Response formatting
}
```

## Data Sources

### Primary Data Source

- **MongoDB Cache**: Stored price history data in `PriceHistory` collection
- **Resolution-based Storage**: Data stored at specific time resolutions
- **Token-specific**: Each token has its own price history records

### Fallback Data Generation

- **Virtual Token Pricing**: For tokens without historical data
- **Sample Data**: Generated based on token characteristics
- **Real-time Calculation**: Based on current market conditions

## Caching Strategy

### Cache Structure

```typescript
interface PriceHistory {
  tokenAddress: string;
  resolution: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
```

### Cache Operations

1. **Lookup**: Query MongoDB for existing data
2. **Gap Detection**: Identify missing time periods
3. **Generation**: Create data for missing periods
4. **Storage**: Save generated data to cache

## Data Processing

### Timestamp Clamping

- **Future Timestamps**: Clamped to current time
- **Past Timestamps**: Clamped to token creation date
- **Resolution Alignment**: Timestamps aligned to resolution boundaries

### Data Aggregation

- **OHLCV Calculation**: Proper aggregation for different timeframes
- **Volume Summation**: Total volume for the period
- **Price Precision**: Maintained according to token decimals

## Error Handling

### Validation Errors

- Missing required parameters
- Invalid timestamp formats
- Unsupported resolutions
- Invalid token addresses

### Processing Errors

- Database connection issues
- Data generation failures
- Cache corruption
- Network timeouts

### Error Response Format

```json
{
  "s": "error",
  "errmsg": "Detailed error message"
}
```

## Performance Considerations

### Optimization Features

- **Database Indexing**: Optimized queries on tokenAddress, resolution, timestamp
- **Caching**: MongoDB-based caching for frequently accessed data
- **Batch Processing**: Efficient handling of large time ranges
- **Memory Management**: Proper cleanup of temporary data

### Response Time Targets

- **Cached Data**: < 100ms
- **Generated Data**: < 500ms
- **Complex Queries**: < 1000ms

## Security Features

### Input Validation

- **Parameter Validation**: All inputs validated before processing
- **SQL Injection Protection**: MongoDB queries use parameterized queries
- **Rate Limiting**: Prevents abuse through excessive requests
- **Token Address Validation**: Ethereum address format validation

### Access Control

- **Public Endpoint**: No authentication required
- **Rate Limiting**: Applied via middleware
- **Request Logging**: All requests logged for monitoring

## Monitoring and Logging

### Logged Information

- Request parameters (tokenAddress, from, to, resolution)
- Processing time
- Cache hit/miss rates
- Error occurrences
- Data generation statistics

### Metrics

- Request volume per token
- Response times
- Error rates
- Cache efficiency

## Integration Examples

### TradingView Integration

```javascript
// TradingView datafeed implementation
getBars: async (
  symbolInfo,
  resolution,
  periodParams,
  onHistoryCallback,
  onErrorCallback
) => {
  try {
    const response = await fetch(
      `/api/tradingview/history?tokenAddress=${tokenAddress}&resolution=${resolution}&from=${periodParams.from}&to=${periodParams.to}`
    );
    const data = await response.json();

    if (data.s === "ok") {
      const bars = data.t.map((time, i) => ({
        time: time * 1000,
        open: data.o[i],
        high: data.h[i],
        low: data.l[i],
        close: data.c[i],
        volume: data.v[i],
      }));
      onHistoryCallback(bars);
    } else {
      onHistoryCallback([], { noData: true });
    }
  } catch (error) {
    onErrorCallback(error.message);
  }
};
```

### Direct API Usage

```javascript
// Fetch price history for a specific token
const fetchPriceHistory = async (tokenAddress, from, to, resolution) => {
  const response = await fetch(
    `/api/tradingview/history?tokenAddress=${tokenAddress}&from=${from}&to=${to}&resolution=${resolution}`
  );
  return await response.json();
};
```

## Testing

### Test Endpoints

- **Health Check**: `/api/tradingview/health`
- **Configuration**: `/api/tradingview/config`
- **Symbol Info**: `/api/tradingview/symbols`

### Test Data

- Use known token addresses with existing price history
- Test various time ranges and resolutions
- Verify error handling with invalid parameters

## Troubleshooting

### Common Issues

1. **No Data Returned**

   - Check if token has price history
   - Verify timestamp range is valid
   - Ensure resolution is supported

2. **Slow Response Times**

   - Check database performance
   - Monitor cache hit rates
   - Review query optimization

3. **Invalid Data**
   - Verify data generation logic
   - Check timestamp alignment
   - Review OHLCV calculations

### Debug Information

- Enable debug logging in development
- Monitor request/response logs
- Check database query performance

## Future Enhancements

1. **Real-time Updates**: WebSocket support for live data
2. **Advanced Caching**: Redis-based caching layer
3. **Data Compression**: Efficient storage of historical data
4. **Analytics**: Price movement analysis and statistics
5. **Multi-chain Support**: Support for multiple blockchain networks
