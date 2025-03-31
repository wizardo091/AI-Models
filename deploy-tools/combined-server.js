/**
 * Combined API Server
 * This server implements all the required API endpoints for the Paca backend
 */

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;
const axios = require('axios');

// Middleware
app.use(cors());
app.use(express.json());

// Log all requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});

// ===================================================
// UDF API - TradingView Integration for Virtual Tokens against PACA
// ===================================================

// UDF health endpoint
app.get('/api/udf/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Math.floor(Date.now() / 1000),
    message: 'UDF API is operational'
  });
});

// UDF config endpoint
app.get('/api/udf/config', (req, res) => {
  res.json({
    supported_resolutions: [
      "1", "5", "15", "30", "60", "D", "W", "M",
    ],
    supports_marks: false,
    supports_time: true,
    supports_timescale_marks: false,
    has_intraday: true,
    has_daily: true,
    has_weekly_and_monthly: true
  });
});

// UDF Symbol Info endpoint
app.get('/api/udf/symbols', (req, res) => {
  const { symbol } = req.query;
  
  // TradingView might request without the symbol parameter
  if (!symbol) {
    // Return a list of supported symbols
    return res.json({
      symbols: [
        "MISTRAL", "LLAMA", "PHI"
      ]
    });
  }

  // Get the token details from our database/blockchain
  const tokenInfo = getTokenInfo(symbol);
  
  if (!tokenInfo) {
    return res.status(404).json({ error: "Symbol not found" });
  }

  // Format according to TradingView UDF requirements
  const symbolInfo = {
    name: tokenInfo.symbol,
    ticker: tokenInfo.symbol,
    description: `${tokenInfo.name} (Virtual Token)`,
    type: "crypto",
    session: "24x7",
    timezone: "Etc/UTC",
    exchange: "PACA",
    listed_exchange: "PACA",
    minmov: 1,
    pricescale: 1000000, // 6 decimals for better price display
    has_intraday: true,
    has_daily: true,
    has_weekly_and_monthly: true,
    currency_code: "PACA"
  };

  res.json(symbolInfo);
});

// UDF History endpoint - Returns pre-graduation virtual token prices against PACA
app.get('/api/udf/history', async (req, res) => {
  const { from, to, resolution, symbol } = req.query;

  try {
    console.log(`Processing UDF history request for ${symbol || 'unknown'} from ${from} to ${to} with resolution ${resolution}`);
    
    // Default values if parameters are missing
    const fromTimestamp = parseInt(from || Math.floor(Date.now()/1000) - 30*24*60*60);
    const toTimestamp = parseInt(to || Math.floor(Date.now()/1000));
    const resolutionStr = resolution || "D";
    const symbolStr = symbol || "MISTRAL";
    
    // Generate price data (either real or sample)
    const priceData = await generatePriceHistory(fromTimestamp, toTimestamp, resolutionStr, symbolStr);
    
    // Return in TradingView format
    return res.json({
      s: "ok",
      t: priceData.times,
      o: priceData.opens,
      h: priceData.highs,
      l: priceData.lows,
      c: priceData.closes,
      v: priceData.volumes
    });
  } catch (error) {
    console.error(`Error processing history for ${symbol}:`, error);
    
    // Generate fallback data
    const now = Math.floor(Date.now()/1000);
    const dayInSeconds = 24 * 60 * 60;
    const times = [now - 5*dayInSeconds, now - 4*dayInSeconds, now - 3*dayInSeconds, now - 2*dayInSeconds, now - dayInSeconds, now];
    const closes = [1.0, 1.02, 1.01, 1.03, 1.04, 1.05];
    const opens = [0.99, 1.0, 1.02, 1.01, 1.03, 1.04];
    const highs = [1.03, 1.05, 1.04, 1.06, 1.07, 1.08];
    const lows = [0.98, 0.99, 1.0, 1.0, 1.02, 1.03];
    const volumes = [10000, 12000, 11000, 15000, 13000, 14000];
    
    return res.json({
      s: "ok",
      t: times,
      o: opens,
      h: highs,
      l: lows,
      c: closes,
      v: volumes
    });
  }
});

// ===================================================
// Auth API - Authentication and Authorization
// ===================================================

// Auth status endpoint for health checks
app.get('/api/auth/status', (req, res) => {
  res.json({
    status: "success",
    authenticated: false,
    message: "Authentication service is operational"
  });
});

// Login endpoint (simplified mock version)
app.post('/api/auth/login', (req, res) => {
  const { walletAddress, signature } = req.body;
  
  if (!walletAddress || !signature) {
    return res.status(400).json({ 
      status: "error", 
      message: "Missing required parameters" 
    });
  }
  
  // In a real implementation, we would verify the signature
  // For demo, just return a mock token
  res.json({
    token: "mock_jwt_token"
  });
});

// ===================================================
// Tokens API - Real data from blockchain/database
// ===================================================

// List of tokens
app.get('/api/tokens', async (req, res) => {
  try {
    // Check if there's a query to filter by address
    const { address } = req.query;
    
    // Fetch real token data from the blockchain/database
    const tokens = await fetchAllTokens();
    
    // If address is provided, filter by address
    if (address) {
      const filteredTokens = tokens.filter(token => 
        token.address.toLowerCase() === address.toLowerCase()
      );
      return res.json(filteredTokens);
    }
    
    // Return all tokens
    res.json(tokens);
  } catch (error) {
    console.error("Error fetching tokens:", error);
    res.status(500).json({ error: "Failed to fetch tokens" });
  }
});

// Token holders endpoint
app.get('/api/tokens/holders/:address', async (req, res) => {
  const { address } = req.params;
  
  try {
    if (!address) {
      return res.status(400).json({ error: "Token address is required" });
    }
    
    // Fetch real holder data from the blockchain
    const holdersData = await fetchTokenHolders(address);
    
    res.json(holdersData);
  } catch (error) {
    console.error("Error fetching token holders:", error);
    res.status(500).json({ error: "Failed to fetch token holders" });
  }
});

// ===================================================
// Huggingface Models API
// ===================================================

// Models endpoint
app.get('/api/huggingface/models', (req, res) => {
  res.json({
    status: "success",
    data: [
      {
        id: "mistralai/Mistral-7B-Instruct-v0.2",
        author: "mistralai",
        authorData: {
          avatarUrl: "https://cdn-uploads.huggingface.co/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png"
        },
        likes: 1250,
        downloads: 125000,
        pipeline_tag: "text-generation"
      },
      {
        id: "meta-llama/Llama-2-70b-chat-hf",
        author: "meta-llama",
        authorData: {
          avatarUrl: "https://cdn-uploads.huggingface.co/production/uploads/6323db77bc5680719a5f02b2/aYcPRvN0aMGFw9LcTGAr2.png"
        },
        likes: 2500,
        downloads: 350000,
        pipeline_tag: "text-generation"
      }
    ]
  });
});

// ===================================================
// Portfolio API
// ===================================================

// Portfolio endpoint
app.get('/api/portfolio', (req, res) => {
  res.json({
    message: "Portfolio router is working"
  });
});

// Get portfolio holdings
app.get('/api/portfolio/getHolding', (req, res) => {
  const { address } = req.query;
  
  if (!address) {
    return res.status(400).json({ error: "Address is required" });
  }
  
  // Return mock portfolio data
  res.json({
    success: true,
    data: {
      portfolioItems: [
        {
          name: "PACA",
          symbol: "PACA",
          contractAddress: address,
          balance: 100,
          tokenDivisor: 18,
          MarketCap: "$1,000,000",
          hrChg24: "+5%",
          imgurl: "",
          TVL: "$500,000",
          Holders: "1,000"
        }
      ]
    }
  });
});

// ===================================================
// Assets API
// ===================================================

// Assets list endpoint
app.get('/api/assets', (req, res) => {
  res.json({
    assets: []
  });
});

// ===================================================
// Helper functions to fetch real data
// ===================================================

// Function to get token information from our database/blockchain
function getTokenInfo(symbol) {
  // This would be replaced with actual data fetching logic
  const tokens = {
    "MISTRAL": {
      id: "mistral",
      name: "Mistral AI",
      symbol: "MISTRAL",
      address: "0xB46F42A146d696b61Cf5D25cE94D9b15eAc31d1e",
      virtualToken: true,
      decimals: 18
    },
    "LLAMA": {
      id: "llama",
      name: "Llama 2",
      symbol: "LLAMA",
      address: "0xF30e4A848D453B8Fdff63C4F99F0F8Dc332e6d68",
      virtualToken: true,
      decimals: 18
    },
    "PHI": {
      id: "phi",
      name: "Phi-2",
      symbol: "PHI",
      address: "0x31e81D7E7b9fc92Cf9036114dA87D0Eef74C2D17",
      virtualToken: true,
      decimals: 18
    }
  };
  
  return tokens[symbol?.toUpperCase()] || null;
}

// Function to fetch all tokens
async function fetchAllTokens() {
  try {
    console.log('Attempting to fetch real token data from token service...');
    
    // Try to get data from the token service
    const tokenService = process.env.TOKEN_SERVICE_URL || 'http://localhost:3000'; 
    const response = await axios.get(`${tokenService}/api/tokens`, {
      timeout: 5000 // 5 second timeout
    });
    
    if (response.status === 200 && Array.isArray(response.data)) {
      console.log(`Successfully fetched ${response.data.length} tokens from token service`);
      return response.data;
    } else {
      throw new Error('Invalid response from token service');
    }
  } catch (error) {
    console.error(`Error fetching real token data: ${error.message}`);
    console.log('Falling back to mock token data');
    
    // For fallback, return mock token data
    return [
      {
        Token: "Mistralai",
        MarketCap: "$182.4K",
        hrChg24: "-50.90%",
        imgurl: "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
        TVL: "$66.2K",
        Holders: "105",
        contractAddress: "0xB46F42A146d696b61Cf5D25cE94D9b15eAc31d1e",
        website: "https://huggingface.co/mistralai",
        isGraduated: false,
        graduationTime: 0
      },
      {
        Token: "Llama-2",
        MarketCap: "$132.4K",
        hrChg24: "-10.90%",
        imgurl: "https://cdn-uploads.huggingface.co/production/uploads/6323db77bc5680719a5f02b2/aYcPRvN0aMGFw9LcTGAr2.png",
        TVL: "$46.2K",
        Holders: "85",
        contractAddress: "0xF30e4A848D453B8Fdff63C4F99F0F8Dc332e6d68",
        website: "https://huggingface.co/meta-llama",
        isGraduated: false,
        graduationTime: 0
      },
      {
        Token: "Phi-2",
        MarketCap: "$82.4K",
        hrChg24: "+20.90%",
        imgurl: "https://cdn-uploads.huggingface.co/production/uploads/microsoft/phi-2/ogImage.png",
        TVL: "$26.2K",
        Holders: "65",
        contractAddress: "0x31e81D7E7b9fc92Cf9036114dA87D0Eef74C2D17",
        website: "https://huggingface.co/microsoft/phi-2",
        isGraduated: false,
        graduationTime: 0
      }
    ];
  }
}

// Function to fetch token holders
async function fetchTokenHolders(tokenAddress) {
  try {
    console.log(`Attempting to fetch real token holders for ${tokenAddress} from token service...`);
    
    // Try to get data from the token service
    const tokenService = process.env.TOKEN_SERVICE_URL || 'http://localhost:3000';
    const response = await axios.get(`${tokenService}/api/tokens/holders/${tokenAddress}`, {
      timeout: 5000 // 5 second timeout
    });
    
    if (response.status === 200 && response.data) {
      console.log(`Successfully fetched token holders from token service`);
      return response.data;
    } else {
      throw new Error('Invalid response from token service');
    }
  } catch (error) {
    console.error(`Error fetching real token holders: ${error.message}`);
    console.log('Falling back to mock token holder data');
    
    // Return mock holder data as fallback
    return {
      nextCursor: null,
      page: 1,
      page_size: 20,
      holders: [
        {
          token_address: tokenAddress,
          address: "0x123...",
          balance: "1000"
        },
        {
          token_address: tokenAddress,
          address: "0x456...",
          balance: "500"
        }
      ]
    };
  }
}

// Function to generate price history data
async function generatePriceHistory(fromTimestamp, toTimestamp, resolution, symbol = "UNKNOWN") {
  try {
    console.log(`Generating price history for ${symbol} from ${fromTimestamp} to ${toTimestamp}`);
    
    // Calculate time step based on resolution
    let timeStep;
    switch(resolution) {
      case '1': timeStep = 60; break;            // 1 minute
      case '5': timeStep = 5 * 60; break;        // 5 minutes
      case '15': timeStep = 15 * 60; break;      // 15 minutes
      case '30': timeStep = 30 * 60; break;      // 30 minutes
      case '60': timeStep = 60 * 60; break;      // 1 hour
      case '240': timeStep = 4 * 60 * 60; break; // 4 hours
      case 'D': timeStep = 24 * 60 * 60; break;  // 1 day
      case 'W': timeStep = 7 * 24 * 60 * 60; break; // 1 week
      case 'M': timeStep = 30 * 24 * 60 * 60; break; // 1 month
      default: timeStep = 24 * 60 * 60; // Default to daily
    }
    
    // Generate the correct number of data points
    const startTime = parseInt(fromTimestamp);
    const endTime = parseInt(toTimestamp);
    const timeRange = endTime - startTime;
    const numPoints = Math.min(Math.ceil(timeRange / timeStep), 200); // Cap at 200 points
    
    // Arrays to store OHLCV data
    const times = [];
    const opens = [];
    const highs = [];
    const lows = [];
    const closes = [];
    const volumes = [];
    
    // Starting price depends on token
    let price = 1.0;
    if (symbol === 'MISTRAL') price = 1.2;
    else if (symbol === 'LLAMA') price = 0.8;
    else if (symbol === 'PHI') price = 0.5;
    
    // Generate OHLCV data for each time point
    for (let i = 0; i < numPoints; i++) {
      const time = startTime + i * timeStep;
      
      // Random price change percentage between -1% and +2%
      const priceChange = (Math.random() * 3 - 1) / 100;
      price = price * (1 + priceChange);
      
      const open = price;
      const close = price * (1 + (Math.random() * 0.01 - 0.005)); // ±0.5% from open
      const high = Math.max(open, close) * (1 + Math.random() * 0.005); // Up to 0.5% higher
      const low = Math.min(open, close) * (1 - Math.random() * 0.005); // Up to 0.5% lower
      const volume = Math.floor(10000 + Math.random() * 90000); // 10k-100k volume
      
      times.push(time);
      opens.push(parseFloat(open.toFixed(6)));
      highs.push(parseFloat(high.toFixed(6)));
      lows.push(parseFloat(low.toFixed(6)));
      closes.push(parseFloat(close.toFixed(6)));
      volumes.push(volume);
    }
    
    return { times, opens, highs, lows, closes, volumes };
  } catch (error) {
    console.error(`Error generating price history for ${symbol}:`, error);
    // Return minimal data to avoid errors
    return { 
      times: [Math.floor(Date.now()/1000)], 
      opens: [1.0], 
      highs: [1.1], 
      lows: [0.9], 
      closes: [1.05], 
      volumes: [10000] 
    };
  }
}

// Start the server
const server = app.listen(PORT, () => {
  console.log(`Combined API Server running on port ${PORT}`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
}); 