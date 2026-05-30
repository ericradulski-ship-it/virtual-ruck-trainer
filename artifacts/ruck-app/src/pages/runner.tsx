import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { useGetWorkout, useCreateSession, getListSessionsQueryKey, getGetSessionStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTime, formatDistance } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Square, AlertTriangle } from "lucide-react";

// ── Web Speech API helper ──────────────────────────────────────────────────
function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  u.pitch = 1.0;
  window.speechSynthesis.speak(u);
}

export default function Runner() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const queryParams = new URLSearchParams(search);
  const workoutId = queryParams.get("workoutId");
  const queryClient = useQueryClient();

  const { data: workout } = useGetWorkout(Number(workoutId), {
    query: { enabled: !!workoutId },
  });
  const createSession = useCreateSession();

  const [setupMode, setSetupMode] = useState(true);
  const [bodyWeight, setBodyWeight] = useState(180);
  const [ruckWeight, setRuckWeight] = useState(30);

  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distance, setDistance] = useState(0);
  const [calories, setCalories] = useState(0);
  const [elevationGain, setElevationGain] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState(3.0);
  const [currentIncline, setCurrentIncline] = useState(5.0);

  // Countdown cue state
  const [nextChangeAlert, setNextChangeAlert] = useState<{
    secondsAway: number;
    nextIncline: number;
    nextSpeed: number;
    label: string;
  } | null>(null);
  const [alertFlash, setAlertFlash] = useState(false);

  // Interval / animation refs
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flashRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Live-value refs (avoids stale closure in setInterval)
  const distanceRef = useRef(0);
  const caloriesRef = useRef(0);
  const elevationRef = useRef(0);
  const elapsedRef = useRef(0);
  const speedRef = useRef(3.0);
  const inclineRef = useRef(5.0);

  // Audio spoken-once guards
  const spokenStartRef = useRef(false);
  const spokenHalfwayRef = useRef(false);
  const spokenOneMinRef = useRef(false);
  const lastAlertBoundaryRef = useRef<number | null>(null);

  const clampIncline = (v: number) => Math.min(10, Math.max(0, Math.round(v * 2) / 2));

  const getActiveSegment = useCallback(
    (dist: number) => {
      if (!workout || workout.segments.length === 0) return null;
      return (
        workout.segments.find((s) => dist >= s.startMile && dist < s.endMile) ||
        workout.segments[workout.segments.length - 1]
      );
    },
    [workout]
  );

  const getNextSegment = useCallback(
    (dist: number) => {
      if (!workout || workout.segments.length === 0) return null;
      const idx = workout.segments.findIndex(
        (s) => dist >= s.startMile && dist < s.endMile
      );
      if (idx === -1 || idx >= workout.segments.length - 1) return null;
      return {
        segment: workout.segments[idx + 1],
        boundary: workout.segments[idx].endMile,
      };
    },
    [workout]
  );

  // ── Main interval tick ──────────────────────────────────────────────────
  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);

        const activeSeg = getActiveSegment(distanceRef.current);
        const activeSpeed = activeSeg ? activeSeg.speed : speedRef.current;
        const activeIncline = activeSeg ? activeSeg.incline : inclineRef.current;

        speedRef.current = activeSpeed;
        inclineRef.current = activeIncline;
        setCurrentSpeed(activeSpeed);
        setCurrentIncline(activeIncline);

        // Distance + elevation
        const addedDistance = activeSpeed / 3600;
        distanceRef.current += addedDistance;
        setDistance(distanceRef.current);

        const rad = Math.atan(activeIncline / 100);
        elevationRef.current += addedDistance * Math.sin(rad) * 5280;
        setElevationGain(elevationRef.current);

        // Calories (MET-based)
        const met = 6 + activeIncline * 0.5 + (ruckWeight / bodyWeight) * 10;
        const bwKg = bodyWeight * 0.453592;
        caloriesRef.current += (met * bwKg) / 3600;
        setCalories(caloriesRef.current);

        const totalDist = workout?.totalDistance ?? 0;

        // ── Audio: Halfway point ───────────────────────────────────────────
        if (
          totalDist > 0 &&
          !spokenHalfwayRef.current &&
          distanceRef.current >= totalDist / 2
        ) {
          spokenHalfwayRef.current = true;
          speak("Halfway point!");
        }

        // ── Audio: One minute remaining ────────────────────────────────────
        if (totalDist > 0 && !spokenOneMinRef.current) {
          const remainingMiles = totalDist - distanceRef.current;
          const secondsLeft = (remainingMiles / activeSpeed) * 3600;
          if (secondsLeft <= 60 && secondsLeft > 0) {
            spokenOneMinRef.current = true;
            speak("One minute remaining!");
          }
        }

        // ── 30-second countdown cue ────────────────────────────────────────
        const next = getNextSegment(distanceRef.current);
        if (next) {
          const distToNext = next.boundary - distanceRef.current;
          const secondsAway = (distToNext / activeSpeed) * 3600;
          if (secondsAway <= 30) {
            setNextChangeAlert({
              secondsAway: Math.round(secondsAway),
              nextIncline: next.segment.incline,
              nextSpeed: next.segment.speed,
              label: next.segment.label ?? "",
            });
            // ── Audio: Terrain change ahead (once per boundary) ────────────
            if (lastAlertBoundaryRef.current !== next.boundary) {
              lastAlertBoundaryRef.current = next.boundary;
              speak("Terrain change ahead!");
            }
          } else {
            setNextChangeAlert(null);
          }
        } else {
          setNextChangeAlert(null);
        }
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [running, workout, bodyWeight, ruckWeight, getActiveSegment, getNextSegment]);

  // Flash animation for the 30s alert banner
  useEffect(() => {
    if (nextChangeAlert) {
      flashRef.current = setInterval(() => setAlertFlash((f) => !f), 600);
    } else {
      setAlertFlash(false);
      if (flashRef.current) clearInterval(flashRef.current);
    }
    return () => {
      if (flashRef.current) clearInterval(flashRef.current);
    };
  }, [!!nextChangeAlert]);

  const startRun = () => {
    // Reset audio guards for a fresh run
    spokenStartRef.current = false;
    spokenHalfwayRef.current = false;
    spokenOneMinRef.current = false;
    lastAlertBoundaryRef.current = null;

    setSetupMode(false);
    setRunning(true);

    // ── Audio: Starting workout ─────────────────────────────────────────
    speak("Starting workout!");
  };

  const endWorkout = () => {
    setRunning(false);

    // ── Audio: Workout complete ─────────────────────────────────────────
    speak("You've completed your workout!");

    createSession.mutate(
      {
        data: {
          workoutId: workout?.id,
          workoutName: workout?.name || "Free Ruck",
          bodyWeight,
          ruckWeight,
          elapsedSeconds: elapsedRef.current,
          distanceCompleted: distanceRef.current,
          elevationGain: elevationRef.current,
          caloriesBurned: caloriesRef.current,
          avgPace: elapsedRef.current / 60 / (distanceRef.current || 1),
        },
      },
      {
        onSuccess: (session) => {
          queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetSessionStatsQueryKey() });
          setLocation(`/summary/${session.id}`);
        },
      }
    );
  };

  // ── Setup Screen ────────────────────────────────────────────────────────
  if (setupMode) {
    return (
      <div className="max-w-md mx-auto space-y-6 mt-12">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-black uppercase tracking-tight">Mission Setup</h1>
          {workout && (
            <p className="text-muted-foreground font-medium">{workout.name}</p>
          )}
        </div>
        <Card className="p-6 space-y-6">
          <div>
            <Label className="text-lg font-bold uppercase tracking-wide">Body Weight (lbs)</Label>
            <Input
              type="number"
              value={bodyWeight}
              min={80}
              max={400}
              onChange={(e) => setBodyWeight(Number(e.target.value))}
              className="text-xl h-12 font-mono"
              data-testid="input-body-weight"
            />
          </div>
          <div>
            <Label className="text-lg font-bold uppercase tracking-wide">Ruck Weight (lbs)</Label>
            <Input
              type="number"
              value={ruckWeight}
              min={0}
              max={100}
              onChange={(e) => setRuckWeight(Number(e.target.value))}
              className="text-xl h-12 font-mono"
              data-testid="input-ruck-weight"
            />
          </div>
          {workout && (
            <div className="bg-muted rounded-lg p-4 space-y-1 text-sm">
              <div className="font-bold uppercase text-xs tracking-wider text-muted-foreground mb-2">Route Overview</div>
              <div className="flex gap-6">
                <span><span className="font-bold">{formatDistance(workout.totalDistance)} mi</span> total</span>
                <span><span className="font-bold">{Math.round(workout.estimatedElevationGain).toLocaleString()} ft</span> gain</span>
                <span><span className="font-bold">{workout.segments.length}</span> segments</span>
              </div>
            </div>
          )}
          <Button
            onClick={startRun}
            className="w-full h-14 text-xl font-black uppercase tracking-wider"
            data-testid="button-start-run"
          >
            Commence Mission
          </Button>
        </Card>
      </div>
    );
  }

  // ── Runner Screen ───────────────────────────────────────────────────────
  const totalDist = workout?.totalDistance ?? 0;
  const progress = totalDist > 0 ? Math.min(100, (distance / totalDist) * 100) : 0;

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col justify-center space-y-6 py-4">
      {/* Workout name + progress bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold uppercase text-muted-foreground tracking-wide">
            {workout?.name || "Free Ruck"}
          </h2>
          {totalDist > 0 && (
            <span className="text-sm font-mono text-muted-foreground">
              {formatDistance(distance)} / {formatDistance(totalDist)} mi
            </span>
          )}
        </div>
        {totalDist > 0 && (
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-1000"
              style={{ width: `${progress}%` }}
              data-testid="progress-bar"
            />
          </div>
        )}
      </div>

      {/* NEXT CHANGE ALERT — 30-second countdown */}
      {nextChangeAlert && (
        <div
          className={`rounded-xl border-2 px-6 py-4 flex items-center gap-4 transition-all duration-300 ${
            alertFlash
              ? "border-amber-500 bg-amber-500/10"
              : "border-amber-500/40 bg-amber-500/5"
          }`}
          data-testid="alert-next-change"
        >
          <AlertTriangle
            className={`w-7 h-7 flex-shrink-0 transition-colors ${
              alertFlash ? "text-amber-500" : "text-amber-500/50"
            }`}
          />
          <div>
            <div className="text-xs font-black uppercase tracking-widest text-amber-600 mb-0.5">
              Next Change in {nextChangeAlert.secondsAway}s
            </div>
            <div className="text-xl font-black font-mono">
              {nextChangeAlert.nextIncline}% grade &nbsp;·&nbsp;{" "}
              {nextChangeAlert.nextSpeed.toFixed(1)} mph
            </div>
            {nextChangeAlert.label ? (
              <div className="text-xs text-muted-foreground mt-0.5">
                {nextChangeAlert.label}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Big elapsed timer */}
      <div className="text-center">
        <div
          className="text-8xl font-mono font-black tabular-nums tracking-tighter text-primary leading-none"
          data-testid="display-elapsed-time"
        >
          {formatTime(elapsedSeconds)}
        </div>
      </div>

      {/* 4-stat cockpit grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
        <CockpitStat label="Distance" value={formatDistance(distance)} unit="MILES" testId="display-distance" />
        <CockpitStat label="Speed" value={currentSpeed.toFixed(1)} unit="MPH" testId="display-speed" />
        <CockpitStat label="Incline" value={currentIncline.toFixed(1)} unit="% GRADE" highlight testId="display-incline" />
        <CockpitStat label="Calories" value={String(Math.round(calories))} unit="KCAL" testId="display-calories" />
      </div>

      {/* Elevation gain */}
      <div className="text-center text-muted-foreground text-sm font-mono">
        <span className="font-bold text-foreground text-lg">
          {Math.round(elevationGain).toLocaleString()} ft
        </span>{" "}
        elevation gain
      </div>

      {/* Free-run controls (only when no workout loaded) */}
      {!workout && (
        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto w-full">
          <div>
            <Label className="text-xs uppercase font-bold tracking-wider">Speed (mph)</Label>
            <Input
              type="number"
              step="0.1"
              min="1"
              max="8"
              value={currentSpeed}
              onChange={(e) => {
                const v = Number(e.target.value);
                speedRef.current = v;
                setCurrentSpeed(v);
              }}
              className="font-mono text-lg h-11"
              data-testid="input-free-speed"
            />
          </div>
          <div>
            <Label className="text-xs uppercase font-bold tracking-wider">Incline (%)</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              max="10"
              value={currentIncline}
              onChange={(e) => {
                const v = clampIncline(Number(e.target.value));
                inclineRef.current = v;
                setCurrentIncline(v);
              }}
              className="font-mono text-lg h-11"
              data-testid="input-free-incline"
            />
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center gap-6 pt-4">
        <Button
          size="lg"
          variant={running ? "secondary" : "default"}
          className="h-20 w-44 text-xl font-black uppercase rounded-2xl"
          onClick={() => setRunning(!running)}
          data-testid="button-pause-resume"
        >
          {running ? (
            <><Pause className="mr-2 h-6 w-6" /> Pause</>
          ) : (
            <><Play className="mr-2 h-6 w-6" /> Resume</>
          )}
        </Button>
        <Button
          size="lg"
          variant="destructive"
          className="h-20 w-44 text-xl font-black uppercase rounded-2xl"
          onClick={endWorkout}
          data-testid="button-end-workout"
          disabled={createSession.isPending}
        >
          <Square className="mr-2 h-6 w-6" /> End
        </Button>
      </div>
    </div>
  );
}

function CockpitStat({
  label,
  value,
  unit,
  highlight,
  testId,
}: {
  label: string;
  value: string;
  unit: string;
  highlight?: boolean;
  testId?: string;
}) {
  return (
    <div className="bg-card p-5 rounded-xl border" data-testid={testId}>
      <div className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2">
        {label}
      </div>
      <div
        className={`text-5xl font-mono font-black tabular-nums ${
          highlight ? "text-accent" : "text-foreground"
        }`}
      >
        {value}
      </div>
      <div className="text-xs font-bold tracking-wider mt-1 text-muted-foreground">{unit}</div>
    </div>
  );
}
