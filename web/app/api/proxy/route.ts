import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTPS since we're using SSL)
const BACKEND_URL = 'https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com';

// Timeout for fetch requests in milliseconds (30 seconds)
const FETCH_TIMEOUT = 30000;

// Function to create a fetch request with timeout
const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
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
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

export async function GET(request: NextRequest) {
  try {
    // Extract the path from the request URL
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
    console.log(`Proxying GET request to: ${BACKEND_URL}/api${targetPath}${queryString}`);
    
    try {
      // Forward the request to the backend with timeout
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

      // Check if the response is OK
      if (!response.ok) {
        console.error(`Backend returned error status: ${response.status}`);
        const errorText = await response.text();
        console.error(`Error response: ${errorText}`);
        
        return NextResponse.json(
          { error: `Backend returned error: ${response.status}`, details: errorText },
          { 
            status: response.status,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
          }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
        }
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend', details: 'The backend server took too long to respond. Please try again later.' },
          { 
            status: 504,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
          }
        );
      }
      
      // For other errors, return a 500 Internal Server Error
      return NextResponse.json(
        { error: 'Failed to fetch data from backend', details: error instanceof Error ? error.message : 'Unknown error' },
        { 
          status: 500,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
          }
        }
      );
    }
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization'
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

      // Check if the response is OK
      if (!response.ok) {
        console.error(`Backend returned error status: ${response.status}`);
        const errorText = await response.text();
        console.error(`Error response: ${errorText}`);
        return NextResponse.json(
          { error: `Backend returned error: ${response.status}`, details: errorText },
          { 
            status: response.status,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
          }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
        }
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend', details: 'The backend server took too long to respond. Please try again later.' },
          { 
            status: 504,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
          }
        );
      }
      
      // For other errors, return a 500 Internal Server Error
      return NextResponse.json(
        { error: 'Failed to fetch data from backend', details: error instanceof Error ? error.message : 'Unknown error' },
        { 
          status: 500,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
          }
        }
      );
    }
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        }
      }
    );
  }
} 