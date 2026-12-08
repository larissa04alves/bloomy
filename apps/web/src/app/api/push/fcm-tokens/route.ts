import { db } from "@bloomy/db";
import { z } from "zod";

import {
  invalidBody,
  notFound,
  parseJson,
  requireUserId,
  unauthorized,
} from "@/server/shared/api";
import { removeSubscription, saveFcmToken } from "@/server/push/service";

const BODY_SCHEMA = z.object({
  token: z
    .string()
    .min(1)
    .max(4096)
    .regex(/^[\w:-]+$/),
});

export async function POST(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const parsed = BODY_SCHEMA.safeParse(await parseJson(request));
  if (!parsed.success) return invalidBody(parsed.error);

  const subscription = await saveFcmToken(db, userId, parsed.data.token);

  // `null` = nada ligado que justifique o aparelho: não grava, e não é erro.
  return Response.json({ subscription }, { status: subscription ? 201 : 200 });
}

export async function DELETE(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const parsed = BODY_SCHEMA.safeParse(await parseJson(request));
  if (!parsed.success) return invalidBody(parsed.error);

  const removed = await removeSubscription(db, userId, parsed.data.token);
  if (!removed) return notFound();

  return Response.json({ ok: true });
}
