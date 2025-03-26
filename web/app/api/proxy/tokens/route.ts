import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL
const BACKEND_URL = 'https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com';

// Mock token data for use when the backend is unavailable
const MOCK_TOKENS = [
  {
    "Token": "llama-2-70b",
    "MarketCap": "$1,245,000",
    "hrChg24": "+5.2%",
    "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/646cf8084eefb026fb8fd8bc/oCTqufkdTkjyGodsx1vo1.png",
    "TVL": "$890,000",
    "Holders": "1,245",
    "contractAddress": "0x1234567890123456789012345678901234567890",
    "website": "https://huggingface.co/meta-llama/Llama-2-70b"
  },
  {
    "Token": "mistralai-7b",
    "MarketCap": "$980,000",
    "hrChg24": "-2.1%",
    "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
    "TVL": "$750,000",
    "Holders": "987",
    "contractAddress": "0x2345678901234567890123456789012345678901",
    "website": "https://huggingface.co/mistralai/Mistral-7B-v0.1"
  },
  {
    "Token": "falcon-40b",
    "MarketCap": "$2,100,000",
    "hrChg24": "+8.7%",
    "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/61a8d1aac664736898ffc84f/AT6cAB5ZNwCcqFMal71WD.jpeg",
    "TVL": "$1,800,000",
    "Holders": "2,134",
    "contractAddress": "0x3456789012345678901234567890123456789012",
    "website": "https://huggingface.co/tiiuae/falcon-40b"
  },
  {
    "Token": "DeepSeek-R1",
    "MarketCap": "$560,000",
    "hrChg24": "+1.8%",
    "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/6538815d1bdb3c40db94fbfa/xMBly9PUMphrFVMxLX4kq.png",
    "TVL": "$420,000",
    "Holders": "654",
    "contractAddress": "0x9771373ea5477b8D2C308D8071EF064C0c442605",
    "website": "https://huggingface.co/deepseek-ai/DeepSeek-R1"
  },
  {
    "Token": "Mistralai",
    "MarketCap": "$25,200",
    "hrChg24": "-1.6%",
    "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
    "TVL": "$24,600",
    "Holders": "551",
    "contractAddress": "0x61D9B582b7a9704479825bfFAbea036cE267f5CF",
    "website": "https://huggingface.co/mistralai/Mistral-Small-24B-Instruct-2501"
  }
];

export async function GET(request: NextRequest) {
  // Standard CORS headers that will be returned regardless of outcome
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  try {
    // Try to fetch from the backend first
    console.log('Attempting to fetch tokens from backend:', `${BACKEND_URL}/api/tokens`);
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(`${BACKEND_URL}/api/tokens`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'Origin': 'https://models.alpacanetwork.ai',
          'Referer': 'https://models.alpacanetwork.ai/'
        },
        cache: 'no-store'
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        console.log('Successfully fetched tokens from backend');
        const tokens = await response.json();
        
        // Return the real data from the backend
        return NextResponse.json(tokens, {
          status: 200,
          headers: {
            ...corsHeaders,
            'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
            'X-Data-Source': 'backend'
          }
        });
      } else {
        console.error('Backend returned error:', response.status, response.statusText);
        // Fall through to use mock data
      }
    } catch (error) {
      console.error('Error fetching from backend:', 
        error instanceof Error ? error.message : String(error)
      );
      // Fall through to use mock data
    }
    
    // If we reach here, the backend request failed, use mock data
    console.log('Using mock token data as fallback');
    return NextResponse.json(MOCK_TOKENS, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Data-Source': 'mock'
      }
    });
  } catch (error) {
    console.error('Unexpected error in tokens endpoint:', 
      error instanceof Error ? error.message : String(error)
    );
    
    // In case of any other error, still return mock data to prevent UI errors
    return NextResponse.json(MOCK_TOKENS, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Data-Source': 'mock-emergency'
      }
    });
  }
}

// Handle OPTIONS requests for CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    }
  });
} 