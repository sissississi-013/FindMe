import { actionGeneric as action } from "convex/server";

const ARCHIVE_URL =
  "https://api.data.jambase.com/v3/festivals/13969984/events?expandExternalIdentifiers=true";

export const getOutsideLandsArchive = action({
  args: {},
  handler: async () => {
    const apiKey = process.env.JAMBASE_API_KEY;
    if (!apiKey) throw new Error("JAMBASE_API_KEY is not configured");
    const response = await fetch(ARCHIVE_URL, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "User-Agent": "FindMe-OutsideLLMs/0.1",
      },
    });
    if (!response.ok) throw new Error(`JamBase request failed: ${response.status}`);
    return response.json();
  },
});
