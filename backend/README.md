# Hugging Face Launcher Backend

A robust Node.js/TypeScript backend service for the Hugging Face Launcher application.

## 🚀 Quick Start

### Prerequisites

- Node.js (v18 or higher)
- MongoDB
- npm or yarn
- TypeScript

### Environment Setup

1. Clone the repository
2. Navigate to the backend directory:
   ```bash
   cd backend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a `.env` file in the root directory:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/huggingface_db
   MONGO_URI_TEST=mongodb://127.0.0.1:27017/huggingface_test_db
   JWT_SECRET=your_jwt_secret
   BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
   TOKEN_ADDRESS=your_token_contract_address
   ```

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server with hot-reload
- `npm run build` - Build the project
- `npm start` - Start production server
- `npm test` - Run tests

### Project Structure

```
backend/
├── src/
│   ├── middleware/     # Express middlewares
│   ├── models/        # MongoDB models
│   ├── routes/        # API routes
│   ├── services/      # Business logic
│   ├── utils/         # Utility functions
│   └── server.ts      # App entry point
├── test/              # Test files
├── .env              # Environment variables
├── tsconfig.json     # TypeScript configuration
└── package.json      # Project dependencies
```

## 📊 TradingView Integration

The application implements the TradingView UDF (Universal Data Feed) API for real-time price charts:

### Endpoints

- `GET /api/udf/config` - Get chart configuration
- `GET /api/udf/symbols` - Get symbol information
- `GET /api/udf/history` - Get price history data
- `GET /api/udf/search` - Search for symbols

### Features

- Real-time price data from blockchain events
- Multiple time resolutions (1m, 5m, 15m, 30m, 1h, 4h, 1D, 1W, 1M)
- Efficient data caching
- OHLCV (Open, High, Low, Close, Volume) data aggregation
- WebSocket support for real-time updates

### Configuration

The TradingView integration requires the following environment variables:

- `BASE_SEPOLIA_RPC_URL` - Base Sepolia RPC endpoint
- `TOKEN_ADDRESS` - The token contract address to monitor

## 🔒 Security Features

Currently implemented:

- **Helmet Security Headers**

  - Content Security Policy (CSP)
    - Default source restrictions (`'self'`)
    - Inline scripts and styles allowed
    - Images from HTTPS and data URIs
    - Connection to Hugging Face API allowed
  - Cross-Origin Protection
    - Embedder Policy enabled
    - Opener Policy enabled
    - Resource Policy configured for cross-origin
  - HTTP Security Headers
    - HSTS with preload and subdomains
    - DNS prefetch control
    - Frame protection (deny)
    - XSS protection
    - Content type sniffing prevention
    - Referrer policy (strict-origin-when-cross-origin)
    - Hidden powered-by header

- Basic CORS protection (all origins allowed)
- Basic error handling middleware
- Ethereum wallet address validation
  - Input validation using express-validator
  - Checksum address verification
  - Signature verification for authentication
- JWT authentication
  - Token-based authentication
  - 1-hour token expiration
  - Nonce-based signup/login flow
  - Secure wallet signature verification

Packages installed but requiring setup:

- Rate limiting (`express-rate-limit`)
- CORS configuration for specific origins

- **Crypto-Secure Authentication**
  - Secure nonce generation using crypto.randomBytes
  - Ethereum wallet signature verification
  - Nonce rotation after each authentication
  - Mongoose schema validation for wallet addresses and nonces

### Security Testing

The application includes comprehensive security tests that verify:

- Content Security Policy headers
- Cross-Origin protection headers
- HSTS configuration
- XSS protection headers
- Frame protection
- Other security headers

Run security tests with other tests:

```bash
npm test
```

## 🧪 Testing

The project uses the following testing stack:

- Mocha - Test runner
- Chai - Assertion library
- Supertest - HTTP testing
- Sinon - Mocking and stubbing
- MongoDB Memory Server - In-memory MongoDB for testing

### Test Features

- Isolated test database using mongodb-memory-server
- Comprehensive test utilities and helpers
- Automatic database cleanup between tests
- Mock providers for blockchain interactions
- Service-level logging during tests

Run tests with:

```bash
npm test
```

## 📝 API Documentation

### Authentication Endpoints

- `GET /api/auth/nonce/:walletAddress` - Get authentication nonce
- `POST /api/auth/verify` - Verify wallet signature
- `POST /api/auth/login` - User login with JWT
- `POST /api/auth/register` - User registration

### Authentication Flow

1. Client requests a nonce for their wallet address
2. Server generates a secure random nonce and stores it
3. Client signs the nonce with their Ethereum wallet
4. Client sends the signature to the server
5. Server verifies the signature and rotates the nonce
6. Server issues a JWT token upon successful verification

### Protected Routes

All protected routes require a valid JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

## 🚀 Deployment

### Production Build

1. Build the project:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm start
   ```

### Environment Variables

Required environment variables for production:

- `MONGO_URI` - MongoDB connection string
- `MONGO_URI_TEST` - MongoDB connection string for test database
- `JWT_SECRET` - Secret for JWT token generation

## 🔍 Error Handling

The application uses a sophisticated error handling mechanism integrated with Winston logging:

### Error Types

- **ApiError** - Custom error class for HTTP-specific errors

  ```typescript
  throw new ApiError(404, "Resource not found");
  ```

- **ValidationError** - For request validation failures
- **AuthenticationError** - For authentication/authorization issues
- **DatabaseError** - For database operation failures

### Error Response Format

All errors return a consistent JSON structure:

```json
{
  "status": "error",
  "message": "Error description",
  "stack": "[only in development]"
}
```

### Error Handling Features

- **Centralized Error Handling**

  - Global error middleware catches all errors
  - Consistent error response format
  - Environment-aware stack trace exposure

- **Automatic Error Logging**

  - Detailed error context logging
  - Request information included
  - Stack traces in development
  - Sensitive data redaction

- **Request Context**

  ```typescript
  {
    error: {
      message: string,
      stack: string,
      name: string,
      statusCode: number
    },
    request: {
      method: string,
      url: string,
      body: object,
      params: object,
      query: object,
      headers: object // Sensitive headers redacted
    }
  }
  ```

- **Security Features**
  - Sanitized error messages in production
  - Hidden stack traces in production
  - Redacted sensitive information
  - Safe error handling for unknown errors

### Usage Example

```typescript
import { ApiError } from "../types/error";

async function getUserById(id: string) {
  try {
    const user = await User.findById(id);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return user;
  } catch (error) {
    // Error middleware will handle this
    throw error;
  }
}
```

### Error Monitoring

Errors are automatically:

- Logged to daily rotating files
- Tagged with severity levels
- Enriched with request context
- Stored with full stack traces (in development)

## 📊 Logging

The application uses a comprehensive logging system built with Winston:

### Features

- **Structured JSON Logging**

  - Consistent log format across the application
  - Timestamp, level, and contextual information
  - JSON format for easy parsing and analysis

- **Environment-based Configuration**

  - Development: Console (colored) + File logging
  - Production: File-only logging with minimal verbosity
  - Test: Configurable logging with MongoDB connection handling

- **Log Rotation**

  - Daily rotating log files
  - Automatic compression of old logs
  - 14-day retention policy
  - 20MB size limit per file

- **Log Levels**
  ```typescript
  {
    error: 0,  // Error conditions
    warn: 1,   // Warning conditions
    info: 2,   // Informational messages
    http: 3,   // HTTP request logging
    debug: 4   // Debug messages
  }
  ```

### Usage

#### Basic Logging

```typescript
import logger from "../config/logger";

logger.info("Operation successful");
logger.error("Error occurred", { error });
```

#### Service Logging

The application implements service-level logging:

```typescript
const logger = createServiceLogger("ServiceName");
logger.info("Operation successful", {
  method: "methodName",
  params: {
    /* params */
  },
});
```

Features:

- Service context tracking
- Method-level logging
- Parameter redaction for sensitive data
- Performance timing
- Request correlation IDs

#### HTTP Request Logging

- Automatic logging of all HTTP requests via Morgan
- Includes method, URL, status, response time
- Skips health check endpoints to reduce noise

#### Error Logging

- Detailed error logging with stack traces
- Request context included with errors
- Sensitive data redaction (auth tokens, credentials)
- Separate files for uncaught exceptions and rejections

### Log Files

Logs are stored in the `logs` directory:

- `logs/application-YYYY-MM-DD.log` - Daily application logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

### Testing

The logging system includes comprehensive tests:

```bash
npm test
```

This will run tests verifying:

- Basic logging functionality
- JSON formatting
- Service logger context
- HTTP request logging
- Error logging
- Log file rotation
