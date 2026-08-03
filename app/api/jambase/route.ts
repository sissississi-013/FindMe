const ARCHIVE_URL =
  "https://api.data.jambase.com/v3/festivals/13969984/events?expandExternalIdentifiers=true";

export async function GET() {
  const apiKey = process.env.JAMBASE_API_KEY;

  if (!apiKey) {
    return Response.json({
      configured: false,
      festivalSeriesId: "jambase:13969984",
      currentEditionId: "jambase:15738826",
      message: "JamBase is ready to connect when the server-side key is configured.",
    });
  }

  const response = await fetch(ARCHIVE_URL, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
      "User-Agent": "FindMe-OutsideLLMs/0.1",
    },
  });

  if (!response.ok) {
    return Response.json(
      { configured: true, error: "JamBase archive request failed." },
      { status: response.status },
    );
  }

  const data = await response.json();
  return Response.json(data, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
