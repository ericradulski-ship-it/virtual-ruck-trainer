import { useGetProgram, useListSessions } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { CheckCircle2, Circle, ChevronRight, Award, Lock } from "lucide-react";
import { formatDistance } from "@/lib/format";

const PROGRAM_ID = 1;

export default function ProgramPage() {
  const { data: program, isLoading } = useGetProgram(PROGRAM_ID);
  const { data: sessions } = useListSessions();

  const completedIds = new Set(
    (sessions ?? [])
      .map((s) => s.workoutId)
      .filter((id): id is number => id !== null && id !== undefined)
  );

  // Map workoutId → most recent completedAt
  const completedDates = new Map<number, string>();
  for (const s of sessions ?? []) {
    if (s.workoutId && !completedDates.has(s.workoutId)) {
      completedDates.set(s.workoutId, s.completedAt);
    }
  }

  const workouts = program?.workouts ?? [];
  const totalCount = workouts.length;
  const completedCount = workouts.filter((w) => completedIds.has(w.id)).length;
  const nextIdx = workouts.findIndex((w) => !completedIds.has(w.id));

  if (isLoading) {
    return (
      <div className="space-y-4 mt-4">
        <Skeleton className="h-32 w-full" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (!program) {
    return (
      <div className="text-center mt-20 text-muted-foreground">
        <Award className="w-16 h-16 mx-auto mb-4 opacity-30" />
        <p>No training program found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Program header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Award className="w-6 h-6 text-primary" />
          <h1 className="text-3xl font-black uppercase tracking-tight">{program.name}</h1>
        </div>
        <p className="text-muted-foreground text-sm max-w-2xl">{program.description}</p>
      </div>

      {/* Progress summary card */}
      <Card className="border-2 border-primary/20">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="text-xl font-black">
              {completedCount} <span className="text-muted-foreground font-normal text-base">of</span> {totalCount} rucks complete
            </div>
            <div className="text-sm font-mono text-muted-foreground">
              {Math.round((completedCount / totalCount) * 100)}%
            </div>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${(completedCount / totalCount) * 100}%` }}
            />
          </div>
          {completedCount === totalCount && (
            <div className="mt-3 text-sm font-bold text-primary flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Program complete — summit reached!
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ruck list */}
      <div className="space-y-3">
        {workouts.map((workout, idx) => {
          const isCompleted = completedIds.has(workout.id);
          const isNext = idx === nextIdx;
          const isLocked = !isCompleted && !isNext;
          const completedAt = completedDates.get(workout.id);

          return (
            <Card
              key={workout.id}
              className={`transition-all ${
                isNext
                  ? "border-2 border-primary/50 bg-primary/5 shadow-sm"
                  : isCompleted
                  ? "border-border bg-muted/30 opacity-80"
                  : "border-border"
              }`}
              data-testid={`card-program-ruck-${workout.programOrder}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  {/* Status icon */}
                  <div className="flex-shrink-0 w-8 flex justify-center">
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6 text-primary" />
                    ) : isNext ? (
                      <Circle className="w-6 h-6 text-primary" />
                    ) : (
                      <Lock className="w-5 h-5 text-muted-foreground/40" />
                    )}
                  </div>

                  {/* Ruck info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                        Ruck {workout.programOrder}
                      </span>
                      {isNext && (
                        <span className="text-xs font-black uppercase tracking-widest text-primary bg-primary/15 px-2 py-0.5 rounded">
                          Next Up
                        </span>
                      )}
                      {isCompleted && completedAt && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(completedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3
                      className={`font-bold leading-tight truncate ${
                        isCompleted ? "line-through text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {/* Strip the "#N: " prefix since we show it separately */}
                      {workout.name.replace(/^#\d+:\s*/, "")}
                    </h3>
                    <div className="flex gap-3 text-xs font-mono text-muted-foreground mt-0.5 flex-wrap">
                      <span>{workout.description?.split(" | ")[0].replace("Pack: ", "")}</span>
                      <span>·</span>
                      <span>{formatDistance(workout.totalDistance)} mi</span>
                      <span>·</span>
                      <span>{Math.round(workout.estimatedElevationGain).toLocaleString()} ft gain</span>
                      <span>·</span>
                      <span>{workout.segments.length} segments</span>
                    </div>
                  </div>

                  {/* Action */}
                  {(isNext || isCompleted) && (
                    <Button
                      asChild
                      size="sm"
                      variant={isCompleted ? "ghost" : "default"}
                      className="flex-shrink-0 font-bold uppercase tracking-wider"
                    >
                      <Link href={`/run?workoutId=${workout.id}`}>
                        {isCompleted ? (
                          "Repeat"
                        ) : (
                          <>Start <ChevronRight className="ml-1 w-4 h-4" /></>
                        )}
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
