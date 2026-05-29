import { useParams, Link } from "wouter";
import { useGetSession } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDistance, formatTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

export default function Summary() {
  const { id } = useParams();
  const { data: session, isLoading } = useGetSession(Number(id), { query: { enabled: !!id } });

  if (isLoading) return <Skeleton className="h-96 w-full max-w-2xl mx-auto mt-12" />;
  if (!session) return <div>Session not found</div>;

  return (
    <div className="max-w-2xl mx-auto mt-12 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black uppercase tracking-tight text-primary">Mission Accomplished</h1>
        <p className="text-lg text-muted-foreground font-medium">{session.workoutName}</p>
      </div>

      <Card className="p-8 border-2 border-primary/20 bg-card">
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-1">
            <div className="text-sm font-bold text-muted-foreground uppercase">Total Distance</div>
            <div className="text-3xl font-mono font-black">{formatDistance(session.distanceCompleted)} mi</div>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-muted-foreground uppercase">Time</div>
            <div className="text-3xl font-mono font-black">{formatTime(session.elapsedSeconds)}</div>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-muted-foreground uppercase">Elevation Gain</div>
            <div className="text-3xl font-mono font-black text-accent">{Math.round(session.elevationGain)} ft</div>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-muted-foreground uppercase">Calories Burned</div>
            <div className="text-3xl font-mono font-black text-destructive">{Math.round(session.caloriesBurned)} kcal</div>
          </div>
        </div>
      </Card>

      <div className="flex justify-center gap-4">
        <Button asChild variant="outline" size="lg" className="font-bold uppercase">
          <Link href="/">Dashboard</Link>
        </Button>
        <Button asChild size="lg" className="font-bold uppercase">
          <Link href="/workouts">New Mission</Link>
        </Button>
      </div>
    </div>
  );
}
