import { db } from "@bloomy/db";
import { z } from "zod";

import { activityWeek, deleteImportedActivities, parseWeekStart, registerActivities } from "@/server/activity/service";
import { invalidBody, parseJson, requireUserId, unauthorized, unprocessable } from "@/server/shared/api";

const ISO = z.iso.datetime({ offset: true });
const COUNT = z.number().int().min(0).nullable();

const ACTIVITY_SCHEMA = z
  .object({
    hcId: z.string().min(1).max(200),
    type: z.string().min(1).max(80),
    startedAt: ISO,
    endedAt: ISO,
    kcal: COUNT,
    hrAvg: COUNT,
    hrMax: COUNT,
    hrSamples: z.array(z.number().int().min(0).max(300)).max(60),
    distanceM: z.number().min(0).nullable(),
    steps: COUNT,
    source: z.string().max(200).nullable(),
    linkSessionId: z.string().min(1).nullable(),
  })
  .refine((a) => Date.parse(a.endedAt) > Date.parse(a.startedAt), "endedAt must be after startedAt");

const BODY_SCHEMA = z.object({ activities: z.array(ACTIVITY_SCHEMA).min(1).max(50) });

export async function GET(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const start = parseWeekStart(new URL(request.url).searchParams.get("week"));
  if (!start) return unprocessable("week must be a monday (YYYY-MM-DD)");

  return Response.json(await activityWeek(db, userId, start));
}

export async function POST(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  const parsed = BODY_SCHEMA.safeParse(await parseJson(request));
  if (!parsed.success) return invalidBody(parsed.error);

  return Response.json(await registerActivities(db, userId, parsed.data.activities), { status: 201 });
}

export async function DELETE(request: Request) {
  const userId = await requireUserId(request);
  if (!userId) return unauthorized();

  await deleteImportedActivities(db, userId);
  return new Response(null, { status: 204 });
}
