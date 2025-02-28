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

  const apiKey = process.env.MORALIS_API_KEY;
  if (!apiKey) {
    console.error("Moralis API key is missing");
    return new Response(
      JSON.stringify({ error: "Moralis API key is not configured" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    console.log("Making request to Moralis API for token:", tokenAddress);
    console.log("API Key present:", !!apiKey);
    
    const options = {
      method: "GET",
      headers: {
        accept: "application/json",
        "X-API-Key": apiKey,
      },
    };

    console.log("Fetching from URL:", `https://deep-index.moralis.io/api/v2.2/erc20/${tokenAddress}/holders?chain=base`);
    
    const response = await fetch(
      `https://deep-index.moralis.io/api/v2.2/erc20/${tokenAddress}/holders?chain=base`,
      options
    );

    console.log("Moralis API Response Status:", response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Moralis API Error Response:", errorText);
      
      return new Response(
        JSON.stringify({ 
          error: "Failed to fetch token holder stats", 
          status: response.status,
          details: errorText
        }),
        {
          status: response.status,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    console.log("Moralis API Response Data:", data);
    
    return new Response(JSON.stringify({ holderCount: data.total }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("API Error:", error);
    return new Response(
      JSON.stringify({ 
        error: "Internal Server Error",
        details: error instanceof Error ? error.message : String(error)
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
