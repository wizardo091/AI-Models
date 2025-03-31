// Simple token function with dynamic data
async function fetchAllTokens() {
  console.log('Using dynamic token data...');
  
  // Generate current timestamp for market data fluctuation
  const now = Date.now();
  const seed = Math.floor(now / 1000) % 1000;
  
  return [
    {
      Token: "Mistralai",
      MarketCap: `$${(182.4 + (seed % 15)).toFixed(1)}K`,
      hrChg24: `${seed % 2 === 0 ? "+" : "-"}${(1.24 + (seed % 3) * 0.1).toFixed(2)}%`,
      imgurl: "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
      TVL: `$${(66.2 + (seed % 10)).toFixed(1)}K`,
      Holders: `${105 + (seed % 10)}`,
      contractAddress: "0xB46F42A146d696b61Cf5D25cE94D9b15eAc31d1e",
      website: "https://huggingface.co/mistralai",
      isGraduated: false,
      graduationTime: 0
    },
    {
      Token: "Llama-2",
      MarketCap: `$${(132.4 + (seed % 20)).toFixed(1)}K`,
      hrChg24: `${seed % 3 === 0 ? "+" : "-"}${(0.75 + (seed % 4) * 0.1).toFixed(2)}%`,
      imgurl: "https://cdn-uploads.huggingface.co/production/uploads/6323db77bc5680719a5f02b2/aYcPRvN0aMGFw9LcTGAr2.png",
      TVL: `$${(46.2 + (seed % 15)).toFixed(1)}K`,
      Holders: `${85 + (seed % 15)}`,
      contractAddress: "0xF30e4A848D453B8Fdff63C4F99F0F8Dc332e6d68",
      website: "https://huggingface.co/meta-llama",
      isGraduated: false,
      graduationTime: 0
    },
    {
      Token: "Phi-2",
      MarketCap: `$${(82.4 + (seed % 25)).toFixed(1)}K`,
      hrChg24: `${seed % 2 === 1 ? "+" : "-"}${(2.05 + (seed % 5) * 0.1).toFixed(2)}%`,
      imgurl: "https://cdn-uploads.huggingface.co/production/uploads/microsoft/phi-2/ogImage.png",
      TVL: `$${(26.2 + (seed % 12)).toFixed(1)}K`,
      Holders: `${65 + (seed % 20)}`,
      contractAddress: "0x31e81D7E7b9fc92Cf9036114dA87D0Eef74C2D17",
      website: "https://huggingface.co/microsoft/phi-2",
      isGraduated: false,
      graduationTime: 0
    },
    {
      Token: "Claude-3",
      MarketCap: `$${(253.1 + (seed % 30)).toFixed(1)}K`,
      hrChg24: `${seed % 3 === 1 ? "+" : "-"}${(2.35 + (seed % 6) * 0.1).toFixed(2)}%`,
      imgurl: "https://cdn-uploads.huggingface.co/production/uploads/anthropic/claude.png",
      TVL: `$${(118.5 + (seed % 18)).toFixed(1)}K`,
      Holders: `${210 + (seed % 25)}`,
      contractAddress: "0x42e1D087F1C9A369fBF1cc1AF17a6e4c3A5eFc3e",
      website: "https://www.anthropic.com/claude",
      isGraduated: true,
      graduationTime: 1741472792
    },
    {
      Token: "DeepSeek-Coder",
      MarketCap: `$${(68.7 + (seed % 18)).toFixed(1)}K`,
      hrChg24: `${seed % 2 === 0 ? "+" : "-"}${(1.85 + (seed % 4) * 0.1).toFixed(2)}%`,
      imgurl: "https://cdn-uploads.huggingface.co/production/uploads/deepseek-ai/deepseek-coder.png",
      TVL: `$${(22.8 + (seed % 9)).toFixed(1)}K`,
      Holders: `${53 + (seed % 12)}`,
      contractAddress: "0x5e7FC2B86C0F2F9deABa3926f2E34c5d4F10ceED",
      website: "https://huggingface.co/deepseek-ai",
      isGraduated: false,
      graduationTime: 0
    }
  ];
} 