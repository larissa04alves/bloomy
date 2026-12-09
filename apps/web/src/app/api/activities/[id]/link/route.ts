import { db } from "@bloomy/db";

import { unlinkActivity } from "@/server/activity/service";
import { notFound, requireUserId, unauthorized } from "@/server/shared/api";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const done = await unlinkActivity(db, userId, (await params).id);
  return done ? new Response(null, { status: 204 }) : notFound();
}
