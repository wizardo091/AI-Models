import { NextResponse } from 'next/server';

// The backend URL (same as in proxy)
const BACKEND_URL = 'https://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com';

// Define types for test results
type TestResult = {
  name: string;
  success: boolean;
  status?: number;
  statusText?: string;
  error?: string;
  bodyPreview?: string;
  isJson?: boolean;
  dataLength?: string | number;
};

type TestResults = {
  timestamp: string;
  tests: TestResult[];
  environment?: {
    runtimeName: string;
    nodeVersion: string;
    platform: string;
    env: string;
  };
};

export async function GET() {
  const results: TestResults = {
    timestamp: new Date().toISOString(),
    tests: []
  };

  // Test 1: Basic HTTP fetch to check if server is reachable
  try {
    const response = await fetch(BACKEND_URL, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Vercel-Deployment-Test'
      },
      cache: 'no-store'
    });

    results.tests.push({
      name: 'Basic HTTP connectivity',
      success: true,
      status: response.status,
      statusText: response.statusText
    });
  } catch (error) {
    results.tests.push({
      name: 'Basic HTTP connectivity',
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }

  // Test 2: Try to connect to the API endpoint directly
  try {
    const response = await fetch(`${BACKEND_URL}/api/tokens`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Vercel-Deployment-Test',
        'Origin': 'https://models.alpacanetwork.ai'
      },
      cache: 'no-store'
    });

    const body = await response.text();
    let data;
    try {
      data = JSON.parse(body);
    } catch (e) {
      data = null;
    }

    results.tests.push({
      name: 'API endpoint direct access',
      success: response.ok,
      status: response.status,
      statusText: response.statusText,
      bodyPreview: body.substring(0, 100) + (body.length > 100 ? '...' : ''),
      isJson: data !== null,
      dataLength: data ? (Array.isArray(data) ? data.length : 'object') : 'not-json'
    });
  } catch (error) {
    results.tests.push({
      name: 'API endpoint direct access',
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }

  // Include known environment information
  results.environment = {
    runtimeName: 'edge',
    nodeVersion: process.version || 'unknown',
    platform: process.platform || 'unknown',
    env: process.env.NODE_ENV || 'unknown'
  };

  return NextResponse.json(results, {
    headers: {
      'Cache-Control': 'no-store'
    }
  });
} 