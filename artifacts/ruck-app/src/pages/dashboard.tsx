import { useGetSessionStats, useListSessions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Route, Zap, Timer } from "lucide-react";
import { formatTime, formatDistance } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: stats, isLoading: loadingStats } = useGetSessionStats();
  const { data: sessions, isLoading: loadingSessions } = useListSessions();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight text-foreground">Command Center</h1>
        <p className="text-muted-foreground mt-2">Your mountain training overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Distance" value={stats ? `${formatDistance(stats.totalDistance)} mi` : ""} loading={loadingStats} icon={<Route className="w-5 h-5 text-primary" />} />
        <StatCard title="Total Ascent" value={stats ? `${stats.totalElevationGain} ft` : ""} loading={loadingStats} icon={<MountainIcon className="w-5 h-5 text-accent" />} />
        <StatCard title="Total Time" value={stats ? formatTime(stats.totalTimeSeconds) : ""} loading={loadingStats} icon={<Timer className="w-5 h-5 text-secondary" />} />
        <StatCard title="Calories Burned" value={stats ? `${Math.round(stats.totalCalories)} kcal` : ""} loading={loadingStats} icon={<Zap className="w-5 h-5 text-destructive" />} />
      </div>

      <div className="flex gap-4">
        <Button asChild size="lg" className="font-bold uppercase tracking-wider">
          <Link href="/workouts">Browse Workouts</Link>
        </Button>
        <Button asChild size="lg" variant="secondary" className="font-bold uppercase tracking-wider">
          <Link href="/run">Quick Start</Link>
        </Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold uppercase">Recent Deployments</h2>
        <div className="space-y-3">
          {loadingSessions ? (
            <Skeleton className="h-20 w-full" />
          ) : sessions?.length ? (
            sessions.slice(0, 3).map(session => (
              <Card key={session.id}>
                <CardContent className="p-4 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold">{session.workoutName || "Free Run"}</h3>
                    <p className="text-sm text-muted-foreground">{new Date(session.completedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-lg">{formatDistance(session.distanceCompleted)} mi</div>
                    <div className="text-sm text-muted-foreground">{formatTime(session.elapsedSeconds)}</div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="text-muted-foreground">No sessions yet. Time to hit the trail.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, loading, icon }: { title: string, value: string, loading: boolean, icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-3xl font-black">{value}</div>}
      </CardContent>
    </Card>
  );
}

function MountainIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
    </svg>
  );
}
