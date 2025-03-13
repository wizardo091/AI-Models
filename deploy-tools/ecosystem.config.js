module.exports = {
  apps: [{
    name: "paca-backend",
    script: "/home/ec2-user/paca-models-backend/dist/src/server.js",
    env: {
      NODE_ENV: "production",
      MONGO_URI: "mongodb://127.0.0.1:27017/huggingface_db",
      RPC_URL: "https://mainnet.base.org",
      BONDING_CONTRACT_ADDRESS: "YOUR_BONDING_CONTRACT_ADDRESS",
      TOKEN_ADDRESS: "YOUR_TOKEN_ADDRESS",
      BASE_SEPOLIA_RPC_URL: "https://sepolia.base.org",
      MORALIS_API_URL: "https://deep-index.moralis.io/api/v2",
      MORALIS_API_KEY: "YOUR_MORALIS_API_KEY"
    }
  }]
} 
