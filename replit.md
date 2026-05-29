# Virtual Ruck Trainer

An interactive virtual rucking web app for treadmill workouts, guiding users through mountain-simulation routes with real-time incline/speed prompts and calorie tracking.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/ruck-app run dev` — run the frontend (port 19114)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-set by Replit DB)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + TanStack Query + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/workouts.ts` — workouts table + segment schema
- `lib/db/src/schema/sessions.ts` — workout_sessions table
- `artifacts/api-server/src/routes/workouts.ts` — workout CRUD routes + preset route
- `artifacts/api-server/src/routes/sessions.ts` — session CRUD + aggregate stats route
- `artifacts/ruck-app/src/pages/runner.tsx` — treadmill runner screen (cockpit display)
- `artifacts/ruck-app/src/pages/dashboard.tsx` — training overview + recent sessions
- `artifacts/ruck-app/src/pages/workout-library.tsx` — browse/manage workouts
- `artifacts/ruck-app/src/pages/workout-builder.tsx` — create/edit custom routes
- `artifacts/ruck-app/src/pages/summary.tsx` — post-workout summary
- `artifacts/ruck-app/src/pages/history.tsx` — session history

## Architecture decisions

- Workouts store segments as JSONB in Postgres — avoids a separate segments table and simplifies reads since segments are always fetched with their workout.
- `GET /workouts/presets` is a dedicated endpoint (not a query param) so the route is registered before `GET /workouts/:id` to avoid Express param shadowing in Express 5.
- MET-based calorie formula: MET = 6 + (incline% × 0.5) + (ruckWeight/bodyWeight × 10), integrated per second in the runner's interval tick.
- Elevation gain is computed server-side on write (stored as `estimated_elevation_gain`) — no need to recompute on every read.
- `totalDistance` and `estimatedElevationGain` are computed from segments on every create/update in the workouts route.

## Product

- **Dashboard** — aggregate training stats (distance, ascent, time, calories) + recent sessions
- **Workout Library** — 4 built-in preset workouts (Summit Approach, High Peak Assault, Endurance Base Builder, Tabata Ruck Intervals) + user-saved workouts
- **Workout Builder** — define custom routes by mile-mark segments with incline % and speed
- **Workout Runner** — cockpit-style display readable from 5 feet away; real-time mile, speed, incline, next-change alert, elapsed time, calories, progress bar
- **Session Summary** — full post-workout stats saved to DB
- **History** — scrollable log of all past sessions

## Gotchas

- After any OpenAPI spec change, always re-run `pnpm --filter @workspace/api-spec run codegen` before touching route handlers or frontend hooks.
- `GET /workouts/presets` must stay registered before `GET /workouts/:id` in the Express router.
- Segments are typed as `WorkoutSegment[]` in the JSONB column — Drizzle does not validate JSONB at the DB level, so Zod validation in routes is essential.
