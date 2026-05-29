import { pgTable, text, serial, timestamp, real, boolean, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workoutSegmentSchema = z.object({
  startMile: z.number(),
  endMile: z.number(),
  incline: z.number(),
  speed: z.number(),
  label: z.string().nullable().optional(),
});

export type WorkoutSegment = z.infer<typeof workoutSegmentSchema>;

export const workoutsTable = pgTable("workouts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  segments: jsonb("segments").notNull().$type<WorkoutSegment[]>(),
  isPreset: boolean("is_preset").notNull().default(false),
  totalDistance: real("total_distance").notNull().default(0),
  estimatedElevationGain: real("estimated_elevation_gain").notNull().default(0),
  programId: integer("program_id"),
  programOrder: integer("program_order"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkoutSchema = createInsertSchema(workoutsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;
export type Workout = typeof workoutsTable.$inferSelect;
