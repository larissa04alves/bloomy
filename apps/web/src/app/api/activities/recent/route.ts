import { db } from "@bloomy/db";

import { activityMatchContext } from "@/server/activity/service";
import { requireUserId, unauthorized } from "@/server/shared/api";

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  return Response.json(await activityMatchContext(db, userId));
}
