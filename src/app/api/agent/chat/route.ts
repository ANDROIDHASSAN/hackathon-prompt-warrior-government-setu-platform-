import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { UserProfileSchema } from "@/lib/types";
import { runSupervisor } from "@/agents/supervisor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ChatInput = z.object({
  message: z.string().min(1).max(2000),
  userId: z.string().max(64).optional(),
  profile: UserProfileSchema.optional(),
  media: z.string().url().max(2048).optional(),
  geo: z.object({ lat: z.number(), lng: z.number() }).optional(),
  conversationId: z.string().max(64).optional(),
  turnIndex: z.number().int().min(0).optional(),
});

// Stricter limit on the agent route so one user can't exhaust provider quotas.
export async function POST(req: Request) {
  const guard = await guardPost(req, ChatInput, { tag: "agent", limit: 20 });
  if (!guard.ok) return guard.res;
  try {
    const result = await runSupervisor(guard.data);
    return json({ result });
  } catch (e) {
    return handleRouteError(e);
  }
}
