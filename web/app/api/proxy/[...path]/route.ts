import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTPS since we're using SSL)
const BACKEND_URL = 'https://backend.alpacanetwork.ai';

// Timeout for fetch requests in milliseconds (30 seconds)
const FETCH_TIMEOUT = 30000;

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
        
        return NextResponse.json(
          { error: `Backend returned error: ${response.status}`, details: errorText },
          { status: response.status }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend', details: 'The backend server took too long to respond. Please try again later.' },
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
          { error: `Backend returned error: ${response.status}`, details: errorText },
          { status: response.status }
        );
      }

      // Get the response data
      const data = await response.json();

      // Return the response
      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    } catch (error) {
      console.error('Fetch error:', error);
      
      // For AbortError (timeout), return a 504 Gateway Timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out while connecting to the backend', details: 'The backend server took too long to respond. Please try again later.' },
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