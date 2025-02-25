export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const modelId = searchParams.get("modelId");

  try {
    // If no modelId is provided, fetch all models
    if (!modelId) {
      const response = await fetch("https://huggingface.co/models-json");
      
      if (!response.ok) {
        return new Response(
          JSON.stringify({ error: "Failed to fetch models" }),
          {
            status: response.status,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      const data = await response.json();
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // If modelId is provided, search for specific model
    const cleanModelId = modelId.replace("model ", "");
    console.log("Fetching model data for cleaned ID:", cleanModelId);

    const response = await fetch(
      `https://huggingface.co/models-json?search=${encodeURIComponent(cleanModelId)}`
    );

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch model data" }),
        {
          status: response.status,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    const models = data.models || [];
    
    // Try to find an exact match first
    const exactMatch = models.find((m: { id: string }) => m.id.toLowerCase() === cleanModelId.toLowerCase());
    const model = exactMatch || models[0];

    if (!model) {
      return new Response(
        JSON.stringify({ error: "Model not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify({ model }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("API Error:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
