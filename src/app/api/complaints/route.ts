import { z } from "zod";
import { guardPost, json, handleRouteError, errorJson } from "@/lib/http";
import { rateLimit, getClientIp } from "@/lib/ratelimit";
import { categorizeAndRoute } from "@/lib/routing";
import { fileComplaint, listComplaints } from "@/lib/store";
import { analyzeImage } from "@/lib/groq";
import { getNagarSevakForLocation, sendSmsMessage } from "@/lib/nagarSevak";
import { logError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FileInput = z.object({
  text: z.string().min(3).max(2000),
  userId: z.string().max(64).optional(),
  media: z.string().max(2048).optional(),
  language: z.string().max(10).default("en"),
  geo: z.object({ lat: z.number(), lng: z.number() }).optional(),
  address: z.string().max(500).optional(),
});

/** File a complaint. Deterministic routing; vision severity if a photo is sent. */
export async function POST(req: Request) {
  const guard = await guardPost(req, FileInput, { tag: "complaint-file", limit: 10 });
  if (!guard.ok) return guard.res;
  try {
    const { text, media, geo } = guard.data;
    const routing = categorizeAndRoute(text);
    const severityFromVision = media ? (await analyzeImage(media)).severity : undefined;
    
    // Check if vision detected critical severity and override priority
    let priority = routing.priority;
    if (severityFromVision === "critical") {
      priority = "critical";
    }

    let finalAddress = guard.data.address;
    let nagarSevakName = undefined;
    let nagarSevakPhone = undefined;
    let nagarSevakMessage = undefined;
    let nagarSevakMessageStatus: "sent" | "failed" | "not_applicable" = "not_applicable";
    let nagarSevakWard = undefined;

    if (geo) {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${geo.lat}&lon=${geo.lng}&zoom=18&addressdetails=1`;
        const res = await fetch(url, {
          headers: {
            "User-Agent": "setu-civic-assistant/1.0.0",
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (!finalAddress && data.display_name) {
            finalAddress = data.display_name;
          }
          
          const suburb = data.address?.suburb || data.address?.neighbourhood || data.address?.city_district || "";
          const city = data.address?.city || data.address?.town || data.address?.village || "";
          const state = data.address?.state || "";
          const postcode = data.address?.postcode || "";

          const ns = await getNagarSevakForLocation(suburb, city, state, postcode);
          if (ns) {
            nagarSevakName = ns.name;
            nagarSevakPhone = ns.phone;
            nagarSevakWard = ns.ward;
            
            // Build the alert message
            const severityLabel = severityFromVision || priority;
            nagarSevakMessage = `Alert: A civic issue with ${severityLabel} priority (${routing.category}) has been reported at your location.\nAddress: ${finalAddress || `Coordinates: ${geo.lat}, ${geo.lng}`}\nDescription: "${text}"`;
            
            // Dispatch SMS
            const success = await sendSmsMessage(ns.phone, nagarSevakMessage);
            nagarSevakMessageStatus = success ? "sent" : "failed";
          }
        }
      } catch (err) {
        logError(err, { where: "complaint-geo-nagarsevak" });
      }
    }

    const complaint = fileComplaint({
      rawText: text,
      department: routing.department,
      departmentId: routing.departmentId,
      category: routing.category,
      priority,
      language: guard.data.language,
      userId: guard.data.userId,
      mediaUrl: media,
      severityFromVision,
      geo,
      address: finalAddress,
      nagarSevakName,
      nagarSevakPhone,
      nagarSevakMessage,
      nagarSevakMessageStatus,
      nagarSevakWard,
    });
    return json({ complaint, routing }, 201);
  } catch (e) {
    return handleRouteError(e);
  }
}

/** List complaints (optionally by userId). */
export function GET(req: Request) {
  const ip = getClientIp(req);
  if (!rateLimit(`complaint-list:${ip}`, 60).success) return errorJson("rate_limited", 429);
  try {
    const userId = new URL(req.url).searchParams.get("userId") ?? undefined;
    return json({ complaints: listComplaints(userId) });
  } catch (e) {
    return handleRouteError(e);
  }
}
