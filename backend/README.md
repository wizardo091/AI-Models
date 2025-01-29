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

## 🔒 Security Features

Currently implemented:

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

- Helmet security headers (`helmet`)
- Rate limiting (`express-rate-limit`)
- CORS configuration for specific origins

## 🧪 Testing

The project uses the following testing stack:

- Mocha - Test runner
- Chai - Assertion library
- Supertest - HTTP testing
- Sinon - Mocking and stubbing

Run tests with:

```bash
npm test
```

## 📝 API Documentation

### Authentication Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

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

The application uses a centralized error handling mechanism:

- Custom error classes for different types of errors
- Standardized error responses
- Detailed logging for debugging

## 📊 Logging

Status: Not configured

While Winston is installed, a proper logging system needs to be set up. Currently, the application uses console.log/error. Required setup:

- Configure Winston logger
- Define log levels and formats
- Set up log rotation
- Add structured logging
- Configure production vs development logging
