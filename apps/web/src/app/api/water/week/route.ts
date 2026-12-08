import { db } from "@bloomy/db";

import { requireUserId, unauthorized } from "@/server/shared/api";
import { waterWeek } from "@/server/water/service";

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  return Response.json({ days: await waterWeek(db, userId) });
}
