import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL - direct URL for token endpoint
const TOKEN_API_URL = 'https://backend.alpacanetwork.ai/api/tokens';

// Maximum number of retry attempts
const MAX_RETRIES = 2;
// Timeout for fetch requests in milliseconds (15 seconds)
const FETCH_TIMEOUT = 15000;

// Debug flag - set to true to see more verbose logs
const DEBUG = true;

// Standard CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

// Always include these non-caching headers
const noCacheHeaders = {
  ...corsHeaders,
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
  'X-Data-Source': 'backend'
};

// Robust fetch function with timeout and retries
const fetchWithRetries = async (url: string, options: RequestInit = {}, retries = 0): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  if (DEBUG) console.log(`[${new Date().toISOString()}] Fetching: ${url} (Attempt ${retries + 1}/${MAX_RETRIES + 1})`);
  
  try {
    const fetchOptions = {
      ...options,
      signal: controller.signal,
      headers: {
        ...options.headers,
        'Accept': 'application/json',
        'Origin': 'https://models.alpacanetwork.ai',
        'Referer': 'https://models.alpacanetwork.ai/'
      }
    };
    
    const response = await fetch(url, fetchOptions);
    clearTimeout(timeoutId);
    
    if (DEBUG) {
      console.log(`[${new Date().toISOString()}] Response status: ${response.status}`);
      console.log(`[${new Date().toISOString()}] Response headers:`, 
        Object.fromEntries(response.headers.entries())
      );
    }
    
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    
    console.error(`[${new Date().toISOString()}] Fetch error:`, 
      error instanceof Error ? error.message : String(error)
    );
    
    // Implement retry logic
    if (retries < MAX_RETRIES) {
      // Exponential backoff - wait longer between retries
      const delay = Math.min(1000 * Math.pow(2, retries), 5000);
      if (DEBUG) console.log(`[${new Date().toISOString()}] Retrying in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return fetchWithRetries(url, options, retries + 1);
    }
    
    throw error;
  }
};

export async function GET(request: NextRequest) {
  const requestId = Math.random().toString(36).substring(2, 10);
  console.log(`[${new Date().toISOString()}] [${requestId}] Token request received`);
  
  try {
    // Force no caching for this request
    const fetchOptions = {
      method: 'GET',
      cache: 'no-store' as RequestCache,
      next: { revalidate: 0 }
    };
    
    const response = await fetchWithRetries(TOKEN_API_URL, fetchOptions);
    
    if (!response.ok) {
      console.error(`[${new Date().toISOString()}] [${requestId}] Backend error: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.error(`[${new Date().toISOString()}] [${requestId}] Error details: ${errorText}`);
      
      return NextResponse.json(
        { 
          error: `Backend API error: ${response.status}`, 
          message: 'Unable to fetch token data from blockchain API',
          timestamp: new Date().toISOString(),
          requestId
        }, 
        { status: response.status, headers: noCacheHeaders }
      );
    }
    
    // Parse the response as JSON
    const tokens = await response.json();
    
    if (!Array.isArray(tokens)) {
      console.error(`[${new Date().toISOString()}] [${requestId}] Unexpected response format:`, tokens);
      
      return NextResponse.json(
        { 
          error: 'Invalid data format', 
          message: 'Backend returned non-array data',
          timestamp: new Date().toISOString(),
          requestId
        }, 
        { status: 500, headers: noCacheHeaders }
      );
    }
    
    console.log(`[${new Date().toISOString()}] [${requestId}] Successfully fetched ${tokens.length} tokens`);
    if (DEBUG && tokens.length > 0) {
      console.log(`[${new Date().toISOString()}] [${requestId}] First token sample:`, tokens[0]);
    }
    
    // Return the tokens with no-cache headers
    return NextResponse.json(tokens, { 
      status: 200, 
      headers: noCacheHeaders
    });
  } catch (error) {
    console.error(`[${new Date().toISOString()}] [${requestId}] Error fetching tokens:`, 
      error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    );
    
    // Check if the error is a timeout
    if (error instanceof DOMException && error.name === 'AbortError') {
      return NextResponse.json(
        { 
          error: 'Request timeout', 
          message: 'Backend API request timed out after ' + (FETCH_TIMEOUT/1000) + ' seconds',
          timestamp: new Date().toISOString(),
          requestId
        }, 
        { status: 504, headers: noCacheHeaders }
      );
    }
    
    // Return a generic error for all other cases
    return NextResponse.json(
      { 
        error: 'Service unavailable', 
        message: 'Unable to fetch token data from blockchain API',
        timestamp: new Date().toISOString(),
        requestId
      }, 
      { status: 503, headers: noCacheHeaders }
    );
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