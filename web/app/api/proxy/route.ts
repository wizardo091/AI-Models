import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTPS since we're using SSL)
const BACKEND_URL = 'https://backend.alpacanetwork.ai';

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

      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        data = text ? JSON.parse(text) : {};
      } else {
        data = await response.text();
      }

      return NextResponse.json(data, {
        status: response.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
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
          status: 503,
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
      
      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        data = text ? JSON.parse(text) : {};
      } else {
        data = await response.text();
      }
      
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