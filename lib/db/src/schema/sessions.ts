import { pgTable, text, serial, timestamp, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sessionsTable = pgTable("workout_sessions", {
  id: serial("id").primaryKey(),
  workoutId: integer("workout_id"),
  workoutName: text("workout_name").notNull(),
  bodyWeight: real("body_weight").notNull(),
  ruckWeight: real("ruck_weight").notNull(),
  elapsedSeconds: integer("elapsed_seconds").notNull(),
  distanceCompleted: real("distance_completed").notNull(),
  elevationGain: real("elevation_gain").notNull(),
  caloriesBurned: real("calories_burned").notNull(),
  avgPace: real("avg_pace").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSessionSchema = createInsertSchema(sessionsTable).omit({
  id: true,
  completedAt: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type WorkoutSession = typeof sessionsTable.$inferSelect;
