import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL
const BACKEND_URL = 'https://backend.alpacanetwork.ai';

export async function GET(request: NextRequest) {
  // Standard CORS headers that will be returned regardless of outcome
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  try {
    console.log('Fetching tokens from: ', `${BACKEND_URL}/api/tokens`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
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
    
    if (!response.ok) {
      console.error('Backend returned error:', response.status, response.statusText);
      return NextResponse.json({ error: 'Failed to fetch data from backend' }, {
        status: 502,
        headers: corsHeaders
      });
    }
    
    console.log('Backend response status:', response.status);
    const tokens = await response.json();
    console.log('API response:', JSON.stringify(tokens.slice(0, 2)));
    
    // Return the real data from the backend with no caching
    return NextResponse.json(tokens, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Data-Source': 'backend'
      }
    });
  } catch (error) {
    console.error('Error fetching from backend:', 
      error instanceof Error ? error.message : String(error)
    );
    
    return NextResponse.json({ error: 'Failed to connect to backend service' }, {
      status: 503,
      headers: corsHeaders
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