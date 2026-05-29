import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { useGetWorkout, useCreateSession, getListSessionsQueryKey, getGetSessionStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTime, formatDistance } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Square } from "lucide-react";

export default function Runner() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const queryParams = new URLSearchParams(search);
  const workoutId = queryParams.get("workoutId");
  const queryClient = useQueryClient();

  const { data: workout } = useGetWorkout(Number(workoutId), { query: { enabled: !!workoutId } });
  const createSession = useCreateSession();

  const [setupMode, setSetupMode] = useState(true);
  const [bodyWeight, setBodyWeight] = useState(180);
  const [ruckWeight, setRuckWeight] = useState(30);

  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distance, setDistance] = useState(0);
  const [calories, setCalories] = useState(0);
  const [elevationGain, setElevationGain] = useState(0);
  
  // Free run defaults
  const [currentSpeed, setCurrentSpeed] = useState(3.0);
  const [currentIncline, setCurrentIncline] = useState(5.0);

  const clampIncline = (v: number) => Math.min(10, Math.max(0, Math.round(v * 2) / 2));

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds(s => s + 1);
        
        // Compute active segment if workout exists
        let activeSpeed = currentSpeed;
        let activeIncline = currentIncline;
        
        if (workout && workout.segments.length > 0) {
          const segment = workout.segments.find(s => distance >= s.startMile && distance < s.endMile) || workout.segments[workout.segments.length - 1];
          activeSpeed = segment.speed;
          activeIncline = segment.incline;
          setCurrentSpeed(activeSpeed);
          setCurrentIncline(activeIncline);
        }

        // Distance = Speed (mph) * (1/3600) hours
        const addedDistance = activeSpeed * (1 / 3600);
        setDistance(d => d + addedDistance);

        // Elevation = Distance * tan(incline) * 5280 ft
        const rad = Math.atan(activeIncline / 100);
        const addedElevation = addedDistance * Math.sin(rad) * 5280;
        setElevationGain(e => e + addedElevation);

        // Calories MET = 6 + (incline% × 0.5) + (extraRuckWeight/bodyWeight × 10)
        const met = 6 + (activeIncline * 0.5) + ((ruckWeight / bodyWeight) * 10);
        const bwKg = bodyWeight * 0.453592;
        // cals per sec = (MET * bwKg * 3.5 / 200 * bwKg) / 3600 -> using simplified: MET * weightKg / 3600
        const calsPerSec = (met * bwKg) / 3600;
        setCalories(c => c + calsPerSec);
        
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [running, currentSpeed, currentIncline, workout, distance, bodyWeight, ruckWeight]);

  const startRun = () => {
    setSetupMode(false);
    setRunning(true);
  };

  const endWorkout = () => {
    setRunning(false);
    
    createSession.mutate({
      data: {
        workoutId: workout?.id,
        workoutName: workout?.name || "Free Ruck",
        bodyWeight,
        ruckWeight,
        elapsedSeconds,
        distanceCompleted: distance,
        elevationGain,
        caloriesBurned: calories,
        avgPace: elapsedSeconds / 60 / (distance || 1)
      }
    }, {
      onSuccess: (session) => {
        queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSessionStatsQueryKey() });
        setLocation(`/summary/${session.id}`);
      }
    });
  };

  if (setupMode) {
    return (
      <div className="max-w-md mx-auto space-y-6 mt-12">
        <h1 className="text-3xl font-black uppercase text-center tracking-tight">Mission Setup</h1>
        <Card className="p-6 space-y-6 bg-card border-card-border">
          <div>
            <Label className="text-lg">Body Weight (lbs)</Label>
            <Input type="number" value={bodyWeight} onChange={e => setBodyWeight(Number(e.target.value))} className="text-xl h-12" />
          </div>
          <div>
            <Label className="text-lg">Ruck Weight (lbs)</Label>
            <Input type="number" value={ruckWeight} onChange={e => setRuckWeight(Number(e.target.value))} className="text-xl h-12" />
          </div>
          <Button onClick={startRun} className="w-full h-14 text-xl font-bold uppercase tracking-wider">
            Commence Mission
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col justify-center space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-bold uppercase text-muted-foreground">{workout?.name || "Free Ruck"}</h2>
        <div className="text-8xl font-mono font-black tabular-nums tracking-tighter text-primary">
          {formatTime(elapsedSeconds)}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
        <div className="bg-card p-6 rounded-xl border">
          <div className="text-sm font-bold uppercase text-muted-foreground mb-2">Distance</div>
          <div className="text-5xl font-mono font-black tabular-nums text-foreground">{formatDistance(distance)}</div>
          <div className="text-sm font-medium mt-1">MILES</div>
        </div>
        <div className="bg-card p-6 rounded-xl border">
          <div className="text-sm font-bold uppercase text-muted-foreground mb-2">Pace (Speed)</div>
          <div className="text-5xl font-mono font-black tabular-nums text-foreground">{currentSpeed.toFixed(1)}</div>
          <div className="text-sm font-medium mt-1">MPH</div>
        </div>
        <div className="bg-card p-6 rounded-xl border">
          <div className="text-sm font-bold uppercase text-muted-foreground mb-2">Incline</div>
          <div className="text-5xl font-mono font-black tabular-nums text-accent">{currentIncline.toFixed(1)}</div>
          <div className="text-sm font-medium mt-1">% GRADE</div>
        </div>
        <div className="bg-card p-6 rounded-xl border">
          <div className="text-sm font-bold uppercase text-muted-foreground mb-2">Calories</div>
          <div className="text-5xl font-mono font-black tabular-nums text-destructive">{Math.round(calories)}</div>
          <div className="text-sm font-medium mt-1">KCAL</div>
        </div>
      </div>

      <div className="flex justify-center gap-6 pt-12">
        <Button 
          size="lg" 
          variant={running ? "secondary" : "default"} 
          className="h-20 w-40 text-xl font-black uppercase rounded-2xl"
          onClick={() => setRunning(!running)}
        >
          {running ? <><Pause className="mr-2 h-6 w-6" /> Pause</> : <><Play className="mr-2 h-6 w-6" /> Resume</>}
        </Button>
        <Button 
          size="lg" 
          variant="destructive" 
          className="h-20 w-40 text-xl font-black uppercase rounded-2xl"
          onClick={endWorkout}
        >
          <Square className="mr-2 h-6 w-6" /> End
        </Button>
      </div>
    </div>
  );
}
