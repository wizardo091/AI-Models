// Simple token holders function with dynamic data
async function fetchTokenHolders(tokenAddress) {
  console.log(`Generating holder data for ${tokenAddress}...`);
  
  // Generate deterministic but varying holder data based on token address
  const seed = parseInt(tokenAddress.slice(-8), 16) || 12345;
  
  // Create a realistic distribution (few large holders, many small holders)
  const holders = [];
  const totalSupply = 1000000; // Assume 1M total supply
  let remainingSupply = totalSupply;
  const holderCount = 50 + (seed % 200);
  
  // Generate top 20 holders
  for (let i = 0; i < 20; i++) {
    // Top holders have more tokens, with some randomization
    const proportion = (20 - i) / 210 + ((seed + i) % 10) / 1000;
    const balance = Math.floor(totalSupply * proportion);
    remainingSupply -= balance;
    
    // Generate a deterministic but realistic address
    const addressSeed = (seed + i * 37) % 10000;
    const address = `0x${addressSeed.toString(16).padStart(4, '0')}...${tokenAddress.substring(38)}`;
    
    holders.push({
      token_address: tokenAddress,
      address: address,
      balance: balance.toLocaleString(),
      percentage: `${(balance / totalSupply * 100).toFixed(2)}%`
    });
  }
  
  return {
    totalHolders: holderCount,
    nextCursor: null,
    page: 1,
    page_size: 20,
    totalSupply: totalSupply.toLocaleString(),
    holders: holders
  };
} 