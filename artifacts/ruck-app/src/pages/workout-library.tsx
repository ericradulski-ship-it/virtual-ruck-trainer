import { useListWorkouts, useListPresetWorkouts } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Play } from "lucide-react";

export default function WorkoutLibrary() {
  const { data: workouts, isLoading } = useListWorkouts();
  const { data: presets, isLoading: loadingPresets } = useListPresetWorkouts();

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Workout Library</h1>
          <p className="text-muted-foreground mt-2">Select your mission profile.</p>
        </div>
        <Button asChild>
          <Link href="/workouts/new">Create Custom</Link>
        </Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold uppercase">Presets</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loadingPresets ? <Skeleton className="h-32 w-full" /> : 
            presets?.map(w => (
              <WorkoutCard key={w.id} workout={w} />
            ))
          }
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold uppercase">Custom</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoading ? <Skeleton className="h-32 w-full" /> : 
            workouts?.length ? workouts.map(w => (
              <WorkoutCard key={w.id} workout={w} />
            )) : <p className="text-muted-foreground">No custom workouts created.</p>
          }
        </div>
      </div>
    </div>
  );
}

function WorkoutCard({ workout }: { workout: any }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="font-bold">{workout.name}</CardTitle>
        <div className="text-sm text-muted-foreground">{workout.description || "Mountain simulation"}</div>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="flex gap-4 text-sm font-mono bg-muted p-2 rounded-md">
          <div>
            <span className="text-muted-foreground block text-xs uppercase">Dist</span>
            <strong>{workout.totalDistance.toFixed(2)} mi</strong>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs uppercase">Ascent</span>
            <strong>~{workout.estimatedElevationGain} ft</strong>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <div className="flex gap-2">
          {!workout.isPreset && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/workouts/${workout.id}/edit`}>Edit</Link>
            </Button>
          )}
        </div>
        <Button asChild size="sm" className="gap-2 font-bold uppercase tracking-wide">
          <Link href={`/run?workoutId=${workout.id}`}>
            <Play className="w-4 h-4" /> Start
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
