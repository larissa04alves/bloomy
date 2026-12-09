import { db } from "@bloomy/db";

import { activityWeeks } from "@/server/activity/service";
import { requireUserId, unauthorized } from "@/server/shared/api";

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  return Response.json({ weeks: await activityWeeks(db, userId) });
}
