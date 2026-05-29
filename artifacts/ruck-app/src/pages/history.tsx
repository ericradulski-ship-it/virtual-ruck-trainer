import { useListSessions } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTime, formatDistance } from "@/lib/format";

export default function History() {
  const { data: sessions, isLoading } = useListSessions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight">Deployment Log</h1>
        <p className="text-muted-foreground mt-2">History of all completed missions.</p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
        ) : sessions?.length ? (
          sessions.map(session => (
            <Card key={session.id}>
              <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                <div>
                  <h3 className="font-bold uppercase">{session.workoutName}</h3>
                  <div className="text-sm text-muted-foreground">{new Date(session.completedAt).toLocaleDateString()}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase font-bold">Distance</div>
                  <div className="font-mono font-bold text-lg">{formatDistance(session.distanceCompleted)} mi</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase font-bold">Time</div>
                  <div className="font-mono font-bold text-lg">{formatTime(session.elapsedSeconds)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase font-bold">Ascent</div>
                  <div className="font-mono font-bold text-lg text-accent">{Math.round(session.elevationGain)} ft</div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center p-12 bg-muted rounded-xl text-muted-foreground">
            No history found. Complete a mission to see it here.
          </div>
        )}
      </div>
    </div>
  );
}
