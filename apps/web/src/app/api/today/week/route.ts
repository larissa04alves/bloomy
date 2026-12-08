import { db } from "@bloomy/db";

import { requireUserId, unauthorized } from "@/server/shared/api";
import { weekProgress } from "@/server/today/week";

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  return Response.json({ days: await weekProgress(db, userId) });
}
