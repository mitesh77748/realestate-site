import { timingSafeEqual } from "node:crypto";
import { JOBS, runJob, type Job } from "@/lib/jobs";

/**
 * Scheduler entry point: GET /api/cron?job=alerts with "Authorization: Bearer CRON_SECRET".
 * Without a job name it runs all jobs. Switched off until CRON_SECRET is set.
 * Run "visits" (CRM sync) every 15 minutes, "saved" (saved-home reminders) every hour and the
 * rest once a day.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const got = (request.headers.get("authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  if (
    !secret ||
    got.length !== secret.length ||
    !timingSafeEqual(Buffer.from(got), Buffer.from(secret))
  )
    return new Response("Forbidden", { status: 403 });
  const want = new URL(request.url).searchParams.get("job");
  const jobs = (want ? [want] : Object.keys(JOBS)).filter(
    (j): j is Job => j in JOBS,
  );
  if (!jobs.length)
    return Response.json({ ok: false, error: "Unknown job" }, { status: 400 });
  const results: Record<string, string> = {};
  for (const j of jobs) results[j] = (await runJob(j, "Scheduler")).result;
  return Response.json({ ok: true, results });
}
