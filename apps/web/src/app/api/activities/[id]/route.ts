import { db } from "@bloomy/db";

import { getActivity, removeActivity } from "@/server/activity/service";
import { notFound, requireUserId, unauthorized } from "@/server/shared/api";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const detail = await getActivity(db, userId, (await params).id);
  return detail ? Response.json(detail) : notFound();
}

export async function DELETE(request: Request, { params }: Params) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const removed = await removeActivity(db, userId, (await params).id);
  return removed ? new Response(null, { status: 204 }) : notFound();
}
