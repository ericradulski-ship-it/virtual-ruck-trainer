import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, workoutsTable, type WorkoutSegment } from "@workspace/db";
import {
  CreateWorkoutBody,
  UpdateWorkoutBody,
  GetWorkoutParams,
  UpdateWorkoutParams,
  DeleteWorkoutParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function calcElevationGain(segments: WorkoutSegment[]): number {
  let gain = 0;
  for (const seg of segments) {
    const miles = seg.endMile - seg.startMile;
    const feet = miles * 5280 * (seg.incline / 100);
    gain += feet;
  }
  return Math.round(gain);
}

function calcTotalDistance(segments: WorkoutSegment[]): number {
  if (segments.length === 0) return 0;
  return Math.max(...segments.map((s) => s.endMile));
}

function serializeWorkout(w: typeof workoutsTable.$inferSelect) {
  return {
    ...w,
    createdAt: w.createdAt.toISOString(),
  };
}

// GET /workouts
router.get("/workouts", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.isPreset, false))
    .orderBy(workoutsTable.createdAt);
  res.json(rows.map(serializeWorkout));
});

// GET /workouts/presets — must come before /workouts/:id
router.get("/workouts/presets", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.isPreset, true))
    .orderBy(workoutsTable.createdAt);
  res.json(rows.map(serializeWorkout));
});

// POST /workouts
router.post("/workouts", async (req, res): Promise<void> => {
  const parsed = CreateWorkoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, description, segments } = parsed.data;
  const totalDistance = calcTotalDistance(segments as WorkoutSegment[]);
  const estimatedElevationGain = calcElevationGain(segments as WorkoutSegment[]);

  const [workout] = await db
    .insert(workoutsTable)
    .values({
      name,
      description: description ?? null,
      segments: segments as WorkoutSegment[],
      isPreset: false,
      totalDistance,
      estimatedElevationGain,
    })
    .returning();

  res.status(201).json(serializeWorkout(workout));
});

// GET /workouts/:id
router.get("/workouts/:id", async (req, res): Promise<void> => {
  const params = GetWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workout] = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.id, params.data.id));

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  res.json(serializeWorkout(workout));
});

// PUT /workouts/:id
router.put("/workouts/:id", async (req, res): Promise<void> => {
  const params = UpdateWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateWorkoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, description, segments } = parsed.data;
  const totalDistance = segments ? calcTotalDistance(segments as WorkoutSegment[]) : undefined;
  const estimatedElevationGain = segments ? calcElevationGain(segments as WorkoutSegment[]) : undefined;

  const [workout] = await db
    .update(workoutsTable)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(segments !== undefined ? { segments: segments as WorkoutSegment[] } : {}),
      ...(totalDistance !== undefined ? { totalDistance } : {}),
      ...(estimatedElevationGain !== undefined ? { estimatedElevationGain } : {}),
    })
    .where(eq(workoutsTable.id, params.data.id))
    .returning();

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  res.json(serializeWorkout(workout));
});

// DELETE /workouts/:id
router.delete("/workouts/:id", async (req, res): Promise<void> => {
  const params = DeleteWorkoutParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(workoutsTable).where(eq(workoutsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
