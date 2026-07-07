import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { routeVoiceCommand } from "@/lib/voiceCommands";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CommandInput = z.object({ utterance: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const guard = await guardPost(req, CommandInput, { tag: "command", limit: 60 });
  if (!guard.ok) return guard.res;
  try {
    return json({ command: routeVoiceCommand(guard.data.utterance) });
  } catch (e) {
    return handleRouteError(e);
  }
}
