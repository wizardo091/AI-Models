import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // Call the ActiveCampaign API
    const response = await fetch(
      "https://alpacanetwork.api-us1.com/api/3/contacts",
      {
        method: "POST",
        headers: {
          "Api-Token": process.env.ACTIVE_CAMPAIGN_API_KEY as string,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contact: {
            email: email,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText: any = await response.json();
      console.error("ActiveCampaign API error:", errorText);
      if (errorText.errors[0].title) {
        return NextResponse.json(
          { error: errorText?.errors[0].title },
          { status: response.status }
        );
      }
      return NextResponse.json(
        { error: "Failed to subscribe email" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
