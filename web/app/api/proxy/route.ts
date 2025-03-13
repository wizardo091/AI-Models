import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTP is fine here since this request happens server-side)
const BACKEND_URL = 'http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001';

export async function GET(request: NextRequest) {
  try {
    // Extract the path from the request URL
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/proxy', '');
    
    // Forward the request to the backend
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method: request.method,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Get the response data
    const data = await response.json();

    // Return the response
    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data from backend' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Extract the path and body from the request
    const url = new URL(request.url);
    const path = url.pathname.replace('/api/proxy', '');
    const body = await request.json();
    
    // Forward the request to the backend
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    // Get the response data
    const data = await response.json();

    // Return the response
    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data from backend' },
      { status: 500 }
    );
  }
} 