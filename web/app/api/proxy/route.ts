import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTPS since we're using SSL)
const BACKEND_URL = 'https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com';

// Timeout for fetch requests in milliseconds (30 seconds)
const FETCH_TIMEOUT = 30000;

// Maximum number of retry attempts
const MAX_RETRIES = 2;

// Function to create a fetch request with timeout and retry logic
const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number, retries = 0) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    console.log(`Proxying request to: ${url} (attempt ${retries + 1}/${MAX_RETRIES + 1})`);
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...options.headers,
        'Origin': 'https://models.alpacanetwork.ai',
        'Referer': 'https://models.alpacanetwork.ai/'
      }
    });
    clearTimeout(id);
    
    // Log response status and headers for debugging
    console.log(`Backend response status: ${response.status}`);
    console.log('Backend response headers:', Object.fromEntries(response.headers.entries()));
    
    return response;
  } catch (error) {
    clearTimeout(id);
    console.error('Fetch error details:', {
      url,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
    
    // Implement retry logic
    if (retries < MAX_RETRIES) {
      console.log(`Retrying request to ${url} (${retries + 1}/${MAX_RETRIES})`);
      // Exponential backoff - wait longer between retries
      const delay = Math.min(1000 * Math.pow(2, retries), 5000);
      await new Promise(resolve => setTimeout(resolve, delay));
      return fetchWithTimeout(url, options, timeout, retries + 1);
    }
    
    throw error;
  }
};

// Mock data for use when the backend is completely unreachable
const getMockTokens = () => {
  return [
    {
      "Token": "llama-2-70b",
      "MarketCap": "$0.00",
      "hrChg24": "+0.00%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/646cf8084eefb026fb8fd8bc/oCTqufkdTkjyGodsx1vo1.png",
      "TVL": "$0.00",
      "Holders": "892",
      "contractAddress": "0x1234567890123456789012345678901234567890",
      "website": "https://huggingface.co/meta-llama/Llama-2-70b",
      "isGraduated": false
    },
    {
      "Token": "mistralai-7b",
      "MarketCap": "$0.00",
      "hrChg24": "+0.00%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/62dac1c7a8ead43d20e3e17a/wrLf5yaGC6ng4XME70w6Z.png",
      "TVL": "$0.00",
      "Holders": "485",
      "contractAddress": "0x2345678901234567890123456789012345678901",
      "website": "https://huggingface.co/mistralai/Mistral-7B-v0.1",
      "isGraduated": false
    },
    {
      "Token": "falcon-40b",
      "MarketCap": "$0.00",
      "hrChg24": "+0.00%",
      "imgurl": "https://cdn-avatars.huggingface.co/v1/production/uploads/61a8d1aac664736898ffc84f/AT6cAB5ZNwCcqFMal71WD.jpeg",
      "TVL": "$0.00",
      "Holders": "378",
      "contractAddress": "0x3456789012345678901234567890123456789012",
      "website": "https://huggingface.co/tiiuae/falcon-40b",
      "isGraduated": false
    }
  ];
};

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/proxy', '');
    const searchParams = url.searchParams.toString();
    const queryString = searchParams ? `?${searchParams}` : '';
    
    let targetPath = path;
    if (path.startsWith('/api/')) {
      targetPath = path.substring(4);
    }
    
    console.log(`Processing GET request:`, {
      originalPath: path,
      targetPath,
      queryString,
      fullUrl: `${BACKEND_URL}/api${targetPath}${queryString}`
    });
    
    try {
      const response = await fetchWithTimeout(
        `${BACKEND_URL}/api${targetPath}${queryString}`,
        {
          method: request.method,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        },
        FETCH_TIMEOUT
      );

      if (!response.ok) {
        console.error(`Backend error response:`, {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries())
        });
        
        const errorText = await response.text();
        console.error(`Error response body:`, errorText);
        
        // If the path is /tokens and we get an error, return mock data
        if (targetPath === '/tokens') {
          console.log('Returning mock token data as fallback');
          return NextResponse.json(getMockTokens(), {
            status: 200,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
              'X-Data-Source': 'fallback'
            }
          });
        }
        
        return NextResponse.json(
          { 
            error: `Backend returned error: ${response.status}`, 
            details: errorText,
            path: targetPath,
            timestamp: new Date().toISOString()
          },
          { 
            status: response.status,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Cache-Control': 'no-store'
            }
          }
        );
      }

      const data = await response.json();

      // Set appropriate cache headers based on the endpoint
      let cacheControl = 'public, s-maxage=60, stale-while-revalidate=300';
      
      // For token data, use shorter cache duration
      if (targetPath.includes('/tokens')) {
        cacheControl = 'public, s-maxage=60, stale-while-revalidate=120';
      }
      // For static data like documentation, use longer cache duration
      else if (targetPath.includes('/docs') || targetPath.includes('/static')) {
        cacheControl = 'public, s-maxage=3600, stale-while-revalidate=86400';
      }

      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': cacheControl
        }
      });
    } catch (error) {
      console.error('Fetch error:', {
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error,
        path: targetPath
      });
      
      // For tokens endpoint, return mock data when all else fails
      if (targetPath === '/tokens') {
        console.log('Returning mock token data after fetch error');
        return NextResponse.json(getMockTokens(), {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
            'X-Data-Source': 'fallback'
          }
        });
      }
      
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { 
            error: 'Request timed out while connecting to the backend', 
            details: 'The backend server took too long to respond. Please try again later.',
            path: targetPath,
            timestamp: new Date().toISOString()
          },
          { 
            status: 504,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Cache-Control': 'no-store'
            }
          }
        );
      }
      
      return NextResponse.json(
        { 
          error: 'Failed to fetch data from backend', 
          details: error instanceof Error ? error.message : 'Unknown error',
          path: targetPath,
          timestamp: new Date().toISOString()
        },
        { 
          status: 500,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Cache-Control': 'no-store'
          }
        }
      );
    }
  } catch (error) {
    console.error('Proxy error:', {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
    return NextResponse.json(
      { 
        error: 'Failed to process request', 
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'no-store'
        }
      }
    );
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    }
  });
}

export async function POST(request: NextRequest) {
  try {
    // Extract the path and body from the request
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/proxy', '');
    
    // Get search params from the request URL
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
            'Accept': 'application/json',
          },
          body: JSON.stringify(body),
        },
        FETCH_TIMEOUT
      );
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Backend error response for POST:`, {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        
        return NextResponse.json(
          { 
            error: `Backend returned error: ${response.status}`, 
            details: errorText,
            path: targetPath,
            timestamp: new Date().toISOString()
          },
          { 
            status: response.status,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Cache-Control': 'no-store'
            }
          }
        );
      }
      
      const data = await response.json();
      
      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'no-store'
        }
      });
    } catch (error) {
      console.error('POST fetch error:', {
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error,
        path: targetPath
      });
      
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { 
            error: 'Request timed out while connecting to the backend', 
            details: 'The backend server took too long to respond. Please try again later.',
            path: targetPath,
            timestamp: new Date().toISOString()
          },
          { 
            status: 504,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Cache-Control': 'no-store'
            }
          }
        );
      }
      
      return NextResponse.json(
        { 
          error: 'Failed to fetch data from backend', 
          details: error instanceof Error ? error.message : 'Unknown error',
          path: targetPath,
          timestamp: new Date().toISOString()
        },
        { 
          status: 500,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Cache-Control': 'no-store'
          }
        }
      );
    }
  } catch (error) {
    console.error('POST proxy error:', {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
    
    return NextResponse.json(
      { 
        error: 'Failed to process POST request', 
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'no-store'
        }
      }
    );
  }
} 