import { db } from "@bloomy/db";
import { z } from "zod";

import { badRequest, requireUserId, unauthorized } from "@/server/shared/api";
import { listRecentSessions } from "@/server/workout/session";

const LIMIT_SCHEMA = z.coerce.number().int().min(1).max(20);

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const raw = new URL(request.url).searchParams.get("limit");
  const limit = raw ? LIMIT_SCHEMA.safeParse(raw) : { success: true as const, data: 3 };
  if (!limit.success) return badRequest("invalid limit");

  return Response.json({ sessions: await listRecentSessions(db, userId, limit.data) });
}
