import { NextRequest, NextResponse } from 'next/server';

// The backend URL (same as in proxy)
const BACKEND_URL = 'https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com';

export async function GET(request: NextRequest) {
  try {
    // Test both direct and NodeJS fetch implementations
    const diagnostics: {
      timestamp: string;
      environment: string | undefined;
      backend_url: string;
      tests: Record<string, any>;
      network?: Record<string, any>;
    } = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      backend_url: BACKEND_URL,
      tests: {}
    };

    try {
      // Test 1: Simple fetch to backend root
      console.log('Testing backend root with fetch');
      const rootResponse = await fetch(`${BACKEND_URL}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Origin': 'https://models.alpacanetwork.ai',
          'Referer': 'https://models.alpacanetwork.ai/'
        },
      });
      
      diagnostics.tests.root_test = {
        status: rootResponse.status,
        headers: Object.fromEntries(rootResponse.headers.entries()),
        ok: rootResponse.ok
      };
    } catch (error) {
      diagnostics.tests.root_test = {
        error: error instanceof Error ? error.message : String(error)
      };
    }

    try {
      // Test 2: Fetch with timeout to API endpoint
      console.log('Testing API endpoint with fetch');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
      const apiResponse = await fetch(`${BACKEND_URL}/api/tokens`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Origin': 'https://models.alpacanetwork.ai',
          'Referer': 'https://models.alpacanetwork.ai/'
        },
      });
      
      clearTimeout(timeoutId);
      
      diagnostics.tests.api_test = {
        status: apiResponse.status,
        headers: Object.fromEntries(apiResponse.headers.entries()),
        ok: apiResponse.ok
      };

      if (apiResponse.ok) {
        try {
          const data = await apiResponse.json();
          diagnostics.tests.api_test.data_preview = data.slice(0, 2);
        } catch (e) {
          diagnostics.tests.api_test.data_error = 'Failed to parse JSON';
        }
      }
    } catch (error) {
      diagnostics.tests.api_test = {
        error: error instanceof Error ? error.message : String(error),
        name: error instanceof Error ? error.name : 'Unknown',
        stack: error instanceof Error ? error.stack : undefined
      };
    }

    // Network diagnostics
    diagnostics.network = {
      dns_lookup: 'Not available in Edge runtime',
      connection_test: 'Not available in Edge runtime'
    };

    return NextResponse.json(diagnostics, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    return NextResponse.json(
      { 
        error: 'Diagnostic test failed', 
        details: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      },
      { 
        status: 500,
        headers: {
          'Cache-Control': 'no-store'
        }
      }
    );
  }
} 