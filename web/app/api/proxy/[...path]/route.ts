import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTP is fine here since this request happens server-side)
const BACKEND_URL = 'http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001';

// Timeout for fetch requests in milliseconds (15 seconds)
const FETCH_TIMEOUT = 15000;

// Function to create a fetch request with timeout
const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

// Function to handle mock data for tokens endpoint
const getMockTokens = () => {
  return [
    {
      Token: "llama-2-70b",
      MarketCap: "$5,000,000.00",
      hrChg24: "+11.11%",
      imgurl: "https://huggingface.co/front/assets/huggingface_logo-noborder.svg",
      TVL: "$2,500,000.00",
      Holders: "875",
      contractAddress: "0x1234567890123456789012345678901234567890",
      website: "https://huggingface.co/meta-llama/Llama-2-70b"
    },
    {
      Token: "mistralai-7b",
      MarketCap: "$3,500,000.00",
      hrChg24: "+7.14%",
      imgurl: "https://huggingface.co/front/assets/huggingface_logo-noborder.svg",
      TVL: "$1,500,000.00",
      Holders: "503",
      contractAddress: "0x2345678901234567890123456789012345678901",
      website: "https://huggingface.co/mistralai/Mistral-7B-v0.1"
    },
    {
      Token: "falcon-40b",
      MarketCap: "$2,500,000.00",
      hrChg24: "+11.11%",
      imgurl: "https://huggingface.co/front/assets/huggingface_logo-noborder.svg",
      TVL: "$1,000,000.00",
      Holders: "642",
      contractAddress: "0x3456789012345678901234567890123456789012",
      website: "https://huggingface.co/tiiuae/falcon-40b"
    }
  ];
};

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    // Reconstruct the path from the path segments
    const path = `/${params.path.join('/')}`;
    
    // Get search params from the request URL
    const url = new URL(request.url);
    const searchParams = url.searchParams.toString();
    const queryString = searchParams ? `?${searchParams}` : '';
    
    // Remove duplicate /api/ if present
    let targetPath = path;
    if (path.startsWith('/api/')) {
      targetPath = path.substring(4); // Remove the leading /api
    }
    
    // Check if this is a tokens request - we'll use this to return mock data if the backend fails
    const isTokensRequest = targetPath === '/tokens' || targetPath === '/tokens:1';
    
    // Log the request details for debugging
    console.log(`Proxying GET request to: ${BACKEND_URL}/api${targetPath}${queryString}`);
    
    try {
      // Forward the request to the backend with timeout
      const response = await fetchWithTimeout(
        `${BACKEND_URL}/api${targetPath}${queryString}`,
        {
          method: request.method,
          headers: {
            'Content-Type': 'application/json',
          },
        },
        FETCH_TIMEOUT
      );

      // Check if the response is OK
      if (!response.ok) {
        console.error(`Backend returned error status: ${response.status}`);
        const errorText = await response.text();
        console.error(`Error response: ${errorText}`);
        
        // If this is a tokens request and we get an error, return mock data
        if (isTokensRequest) {
          console.log('Returning mock token data due to backend error');
          return NextResponse.json(getMockTokens(), { status: 200 });
        }
        
        return NextResponse.json(
          { error: `Backend returned error: ${response.status}` },
          { status: response.status }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // If this is a tokens request and we get a timeout or other error, return mock data
      if (isTokensRequest) {
        console.log('Returning mock token data due to fetch error');
        return NextResponse.json(getMockTokens(), { status: 200 });
      }
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend' },
          { status: 504 }
        );
      }
      
      // For other errors, return a 500 Internal Server Error
      return NextResponse.json(
        { error: 'Failed to fetch data from backend', details: error instanceof Error ? error.message : 'Unknown error' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    // Reconstruct the path from the path segments
    const path = `/${params.path.join('/')}`;
    
    // Get search params from the request URL
    const url = new URL(request.url);
    const searchParams = url.searchParams.toString();
    const queryString = searchParams ? `?${searchParams}` : '';
    
    // Remove duplicate /api/ if present
    let targetPath = path;
    if (path.startsWith('/api/')) {
      targetPath = path.substring(4); // Remove the leading /api
    }
    
    // Log the request details for debugging
    console.log(`Proxying POST request to: ${BACKEND_URL}/api${targetPath}${queryString}`);
    
    try {
      // Get the request body
      const body = await request.json();
      
      // Forward the request to the backend with timeout
      const response = await fetchWithTimeout(
        `${BACKEND_URL}/api${targetPath}${queryString}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
        FETCH_TIMEOUT
      );

      // Check if the response is OK
      if (!response.ok) {
        console.error(`Backend returned error status: ${response.status}`);
        const errorText = await response.text();
        console.error(`Error response: ${errorText}`);
        return NextResponse.json(
          { error: `Backend returned error: ${response.status}` },
          { status: response.status }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend' },
          { status: 504 }
        );
      }
      
      // For other errors, return a 500 Internal Server Error
      return NextResponse.json(
        { error: 'Failed to fetch data from backend', details: error instanceof Error ? error.message : 'Unknown error' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 