import { Router, type IRouter } from "express";
import { eq, isNull, inArray } from "drizzle-orm";
import { db, workoutsTable, sessionsTable, programsTable } from "@workspace/db";
import { GetProgramParams } from "@workspace/api-zod";

const router: IRouter = Router();

function serializeWorkout(w: typeof workoutsTable.$inferSelect) {
  return { ...w, createdAt: w.createdAt.toISOString() };
}

function serializeProgram(p: typeof programsTable.$inferSelect) {
  return { ...p, createdAt: p.createdAt.toISOString() };
}

// GET /programs
router.get("/programs", async (req, res): Promise<void> => {
  const programs = await db.select().from(programsTable).orderBy(programsTable.createdAt);

  const allProgramWorkouts = await db
    .select({ id: workoutsTable.id, programId: workoutsTable.programId })
    .from(workoutsTable)
    .where(isNull(workoutsTable.programId).not ? undefined : undefined);

  const workoutsByProgram = new Map<number, number[]>();
  for (const w of allProgramWorkouts) {
    if (w.programId !== null && w.programId !== undefined) {
      const arr = workoutsByProgram.get(w.programId) ?? [];
      arr.push(w.id);
      workoutsByProgram.set(w.programId, arr);
    }
  }

  const result = await Promise.all(
    programs.map(async (p) => {
      const workoutIds = workoutsByProgram.get(p.id) ?? [];
      let completedCount = 0;
      if (workoutIds.length > 0) {
        const sessions = await db
          .selectDistinct({ workoutId: sessionsTable.workoutId })
          .from(sessionsTable)
          .where(inArray(sessionsTable.workoutId, workoutIds));
        completedCount = sessions.length;
      }
      return {
        ...serializeProgram(p),
        workoutCount: workoutIds.length,
        completedCount,
      };
    })
  );

  res.json(result);
});

// GET /programs/:id
router.get("/programs/:id", async (req, res): Promise<void> => {
  const params = GetProgramParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [program] = await db
    .select()
    .from(programsTable)
    .where(eq(programsTable.id, params.data.id));

  if (!program) {
    res.status(404).json({ error: "Program not found" });
    return;
  }

  const workouts = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.programId, params.data.id))
    .orderBy(workoutsTable.programOrder);

  const workoutIds = workouts.map((w) => w.id);
  let completedCount = 0;
  if (workoutIds.length > 0) {
    const sessions = await db
      .selectDistinct({ workoutId: sessionsTable.workoutId })
      .from(sessionsTable)
      .where(inArray(sessionsTable.workoutId, workoutIds));
    completedCount = sessions.length;
  }

  res.json({
    ...serializeProgram(program),
    workouts: workouts.map(serializeWorkout),
    completedCount,
  });
});

// GET /programs/:id/next — must register before /:id to avoid shadowing
router.get("/programs/:id/next", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid program id" });
    return;
  }

  const [program] = await db
    .select()
    .from(programsTable)
    .where(eq(programsTable.id, id));

  if (!program) {
    res.status(404).json({ error: "Program not found" });
    return;
  }

  const workouts = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.programId, id))
    .orderBy(workoutsTable.programOrder);

  if (workouts.length === 0) {
    res.status(404).json({ error: "No workouts in program" });
    return;
  }

  const workoutIds = workouts.map((w) => w.id);

  const completedSessions = await db
    .selectDistinct({ workoutId: sessionsTable.workoutId })
    .from(sessionsTable)
    .where(inArray(sessionsTable.workoutId, workoutIds));

  const completedIds = new Set(
    completedSessions.map((s) => s.workoutId).filter((id): id is number => id !== null)
  );

  const lastSession = await db
    .select({ completedAt: sessionsTable.completedAt })
    .from(sessionsTable)
    .where(inArray(sessionsTable.workoutId, workoutIds))
    .orderBy(sessionsTable.completedAt)
    .limit(1);

  const nextWorkout = workouts.find((w) => !completedIds.has(w.id));

  if (!nextWorkout) {
    res.status(404).json({ error: "All workouts in this program are complete" });
    return;
  }

  res.json({
    workout: serializeWorkout(nextWorkout),
    programName: program.name,
    completedCount: completedIds.size,
    totalCount: workouts.length,
    lastCompletedAt:
      lastSession.length > 0 ? lastSession[0].completedAt.toISOString() : null,
  });
});

export default router;
