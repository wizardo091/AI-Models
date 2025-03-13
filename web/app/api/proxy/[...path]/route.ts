import { NextRequest, NextResponse } from 'next/server';

// The actual backend URL (HTTP is fine here since this request happens server-side)
const BACKEND_URL = 'http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3001';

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
    
    // Forward the request to the backend
    const response = await fetch(`${BACKEND_URL}/api${targetPath}${queryString}`, {
      method: request.method,
      headers: {
        'Content-Type': 'application/json',
      },
    });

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
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data from backend' },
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
    
    // Get the request body
    const body = await request.json();
    
    // Forward the request to the backend
    const response = await fetch(`${BACKEND_URL}/api${targetPath}${queryString}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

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
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data from backend' },
      { status: 500 }
    );
  }
} 