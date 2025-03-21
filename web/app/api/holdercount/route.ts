export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get("tokenAddress");

  if (!tokenAddress) {
    return new Response(
      JSON.stringify({ error: "Token Address is required" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const apiKey = process.env.NEXT_PUBLIC_BASESCAN_API_KEY;
  if (!apiKey) {
    console.error("BaseScan API key is missing");
    return new Response(
      JSON.stringify({ error: "BaseScan API key is not configured", holderCount: 0 }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    console.log("Making request to Etherscan V2 API for token:", tokenAddress);
    console.log("API Key present:", !!apiKey);
    
    const etherscanV2Url = 'https://api.etherscan.io/v2/api';
    const url = new URL(etherscanV2Url);
    url.searchParams.set('chainid', '8453');
    url.searchParams.set('module', 'token');
    url.searchParams.set('action', 'tokenholderlist');
    url.searchParams.set('contractaddress', tokenAddress);
    url.searchParams.set('apikey', apiKey);
    url.searchParams.set('page', '1');
    url.searchParams.set('offset', '100');
    
    console.log("Fetching from URL:", url.toString());
    
    const response = await fetch(url.toString());

    console.log("Etherscan V2 API Response Status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Etherscan V2 API Error Response:", errorText);
      
      return new Response(
        JSON.stringify({ holderCount: 0, error: "API request failed" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    console.log("Etherscan V2 API Response Data:", data);
    
    if (data.status === '1' && data.result) {
      const holderCount = data.result.length;
      return new Response(JSON.stringify({ holderCount }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } else if (data.status === '0' && data.message === 'No token holder found') {
      return new Response(JSON.stringify({ holderCount: 0 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } else {
      return new Response(
        JSON.stringify({ 
          holderCount: 0, 
          error: data.message || "Unknown error"
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  } catch (error) {
    console.error("API Error:", error);
    
    return new Response(
      JSON.stringify({ 
        holderCount: 0,
        error: "Internal Server Error",
        details: error instanceof Error ? error.message : String(error)
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
