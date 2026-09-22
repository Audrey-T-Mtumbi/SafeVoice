// Supabase Edge Function: send-whatsapp-alert
// Deploy with: supabase functions deploy send-whatsapp-alert
//
// Sends a WhatsApp message to both admins via CallMeBot (free WhatsApp API)
// for EVERY report submitted. Reports of a "serious" type (see SERIOUS_TYPES
// below, e.g. Battery/Theft) are marked 🚨 URGENT; all others are marked 🔔
// as a normal notification. No reporter identity is ever included — this
// function only ever receives incident type, description, and coordinates.
//
// SETUP REQUIRED BEFORE THIS WORKS:
// 1. On EACH admin's phone, send this exact message to CallMeBot's WhatsApp number
//    (+34 644 84 71 88): "I allow callmebot to send me messages"
// 2. CallMeBot will reply to each admin with their own API key (a number).
// 3. Set these as Supabase secrets (repeat _1 and _2 for each admin):
//    supabase secrets set CALLMEBOT_PHONE_1=+26371499441  (admin 1 number, no + or spaces)
//    supabase secrets set CALLMEBOT_APIKEY_1=123456        (admin 1's key from CallMeBot)
//    supabase secrets set CALLMEBOT_PHONE_2=15559876543   (admin 2 number, no + or spaces)
//    supabase secrets set CALLMEBOT_APIKEY_2=654321        (admin 2's key from CallMeBot)
// 4. OPTIONAL — once your webapp is deployed (e.g. on Vercel/Netlify), set its base URL
//    so each WhatsApp message includes a direct link to the admin dashboard:
//    supabase secrets set DASHBOARD_URL=https://your-deployed-url.com
//    (Leave this unset and the message simply omits the dashboard link.)

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AlertPayload {
  incidentType: string;      // e.g. "Battery", "Theft", "Bullying", "Harassment", etc.
  description: string;
  latitude: number;
  longitude: number;
  trackingId?: string;
}

// Incident types considered urgent/serious — adjust this list as needed
const SERIOUS_TYPES = ["Battery", "Theft"];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { incidentType, description, latitude, longitude, trackingId }: AlertPayload =
      await req.json();

    if (!incidentType || latitude == null || longitude == null) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: incidentType, latitude, longitude" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const admins = [
      {
        phone: Deno.env.get("CALLMEBOT_PHONE_1"),
        apikey: Deno.env.get("CALLMEBOT_APIKEY_1"),
      },
      {
        phone: Deno.env.get("CALLMEBOT_PHONE_2"),
        apikey: Deno.env.get("CALLMEBOT_APIKEY_2"),
      },
    ].filter((admin) => admin.phone && admin.apikey);

    if (admins.length === 0) {
      console.error("No CALLMEBOT_PHONE_*/CALLMEBOT_APIKEY_* secrets configured");
      return new Response(
        JSON.stringify({ error: "WhatsApp alert not configured on server" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
    const isSerious = SERIOUS_TYPES.includes(incidentType);

    // Base URL of the deployed webapp, e.g. https://safevoice.vercel.app
    // Set with: supabase secrets set DASHBOARD_URL=https://your-deployed-url.com
    const dashboardBaseUrl = Deno.env.get("DASHBOARD_URL");
    const dashboardLink = dashboardBaseUrl
      ? `${dashboardBaseUrl.replace(/\/$/, "")}/admin/dashboard`
      : null;

    const messageLines = [
      isSerious ? "🚨 SafeVoice URGENT ALERT 🚨" : "🔔 SafeVoice New Report",
      `Type: ${incidentType}`,
      trackingId ? `Tracking ID: ${trackingId}` : null,
      `Description: ${description || "No description provided"}`,
      `Location: ${mapsLink}`,
      dashboardLink ? `Dashboard: ${dashboardLink}` : null,
    ].filter(Boolean);

    const message = messageLines.join("\n");

    const results = await Promise.all(
      admins.map(async ({ phone, apikey }) => {
        const callMeBotUrl = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodeURIComponent(
          message
        )}&apikey=${apikey}`;

        try {
          const response = await fetch(callMeBotUrl);
          const resultText = await response.text();
          return { phone, ok: response.ok, resultText };
        } catch (err) {
          return {
            phone,
            ok: false,
            resultText: err instanceof Error ? err.message : "Unknown fetch error",
          };
        }
      })
    );

    const anyFailed = results.some((r) => !r.ok);
    if (anyFailed) {
      console.error("One or more WhatsApp alerts failed:", results);
    }

    return new Response(
      JSON.stringify({ success: !anyFailed, mapsLink, results }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("send-whatsapp-alert error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});