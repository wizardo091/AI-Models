import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get("tokenAddress");

  if (!tokenAddress) {
    return NextResponse.json(
      { error: "Token Address is required" },
      { status: 400 }
    );
  }

  const apiKey = process.env.NEXT_PUBLIC_BASESCAN_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "BaseScan API key is not configured", holderCount: 0 },
      { status: 200 }
    );
  }

  try {
    const etherscanV2Url = 'https://api.etherscan.io/v2/api';
    const url = new URL(etherscanV2Url);
    url.searchParams.set('chainid', '8453');
    url.searchParams.set('module', 'token');
    url.searchParams.set('action', 'tokenholderlist');
    url.searchParams.set('contractaddress', tokenAddress);
    url.searchParams.set('apikey', apiKey);
    url.searchParams.set('page', '1');
    url.searchParams.set('offset', '100');
    
    const response = await fetch(url.toString());
    
    if (!response.ok) {
      return NextResponse.json(
        { holderCount: 0, error: "API request failed" },
        { status: 200 }
      );
    }

    const data = await response.json();
    
    if (data.status === '1' && data.result) {
      const holderCount = data.result.length;
      return NextResponse.json({ holderCount }, { status: 200 });
    } else if (data.status === '0' && data.message === 'No token holder found') {
      return NextResponse.json({ holderCount: 0 }, { status: 200 });
    } else {
      return NextResponse.json({ 
        holderCount: 0, 
        error: data.message || "Unknown error"
      }, { status: 200 });
    }
  } catch (error) {
    return NextResponse.json({ 
      holderCount: 0,
      error: "Internal Server Error",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 200 });
  }
}
