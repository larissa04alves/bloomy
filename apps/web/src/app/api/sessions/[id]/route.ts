import { db } from "@bloomy/db";

import { sessionWithActivity } from "@/server/activity/service";
import { notFound, requireUserId, unauthorized } from "@/server/shared/api";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const detail = await sessionWithActivity(db, userId, (await params).id);
  return detail ? Response.json(detail) : notFound();
}
