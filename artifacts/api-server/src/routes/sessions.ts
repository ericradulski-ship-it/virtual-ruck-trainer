import { Router, type IRouter } from "express";
import { eq, sum, avg, count } from "drizzle-orm";
import { db, sessionsTable } from "@workspace/db";
import {
  CreateSessionBody,
  GetSessionParams,
  DeleteSessionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeSession(s: typeof sessionsTable.$inferSelect) {
  return {
    ...s,
    completedAt: s.completedAt.toISOString(),
  };
}

// GET /sessions
router.get("/sessions", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(sessionsTable)
    .orderBy(sessionsTable.completedAt);
  res.json(rows.map(serializeSession));
});

// GET /sessions/stats — must come before /sessions/:id
router.get("/sessions/stats", async (req, res): Promise<void> => {
  const [stats] = await db
    .select({
      totalSessions: count(sessionsTable.id),
      totalDistance: sum(sessionsTable.distanceCompleted),
      totalElevationGain: sum(sessionsTable.elevationGain),
      totalCalories: sum(sessionsTable.caloriesBurned),
      totalTimeSeconds: sum(sessionsTable.elapsedSeconds),
      avgPace: avg(sessionsTable.avgPace),
    })
    .from(sessionsTable);

  res.json({
    totalSessions: Number(stats.totalSessions ?? 0),
    totalDistance: Number(stats.totalDistance ?? 0),
    totalElevationGain: Number(stats.totalElevationGain ?? 0),
    totalCalories: Number(stats.totalCalories ?? 0),
    totalTimeSeconds: Number(stats.totalTimeSeconds ?? 0),
    avgPace: Number(stats.avgPace ?? 0),
  });
});

// POST /sessions
router.post("/sessions", async (req, res): Promise<void> => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [session] = await db
    .insert(sessionsTable)
    .values(parsed.data)
    .returning();

  res.status(201).json(serializeSession(session));
});

// GET /sessions/:id
router.get("/sessions/:id", async (req, res): Promise<void> => {
  const params = GetSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, params.data.id));

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.json(serializeSession(session));
});

// DELETE /sessions/:id
router.delete("/sessions/:id", async (req, res): Promise<void> => {
  const params = DeleteSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(sessionsTable).where(eq(sessionsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
