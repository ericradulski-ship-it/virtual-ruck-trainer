import { useState } from "react";
import { useGetSessionStats, useListSessions, useListPresetWorkouts, useListWorkouts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Route, Zap, Timer, TrendingUp } from "lucide-react";
import { formatTime, formatDistance } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

export default function Dashboard() {
  const { data: stats, isLoading: loadingStats } = useGetSessionStats();
  const { data: sessions, isLoading: loadingSessions } = useListSessions();
  const { data: presets } = useListPresetWorkouts();
  const { data: saved } = useListWorkouts();

  const allWorkouts = [...(presets ?? []), ...(saved ?? [])];
  const [selectedId, setSelectedId] = useState<string>("");

  const selectedWorkout = allWorkouts.find(w => String(w.id) === selectedId);

  const chartData = selectedWorkout
    ? selectedWorkout.segments.flatMap((seg, i) => {
        const points = [];
        if (i === 0) points.push({ mile: seg.startMile, incline: seg.incline });
        points.push({ mile: seg.endMile, incline: seg.incline });
        return points;
      })
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight text-foreground">Command Center</h1>
        <p className="text-muted-foreground mt-2">Your mountain training overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Distance" value={stats ? `${formatDistance(stats.totalDistance)} mi` : ""} loading={loadingStats} icon={<Route className="w-5 h-5 text-primary" />} />
        <StatCard title="Total Ascent" value={stats ? `${Math.round(stats.totalElevationGain)} ft` : ""} loading={loadingStats} icon={<MountainIcon className="w-5 h-5 text-accent" />} />
        <StatCard title="Total Time" value={stats ? formatTime(stats.totalTimeSeconds) : ""} loading={loadingStats} icon={<Timer className="w-5 h-5 text-secondary" />} />
        <StatCard title="Calories Burned" value={stats ? `${Math.round(stats.totalCalories)} kcal` : ""} loading={loadingStats} icon={<Zap className="w-5 h-5 text-destructive" />} />
      </div>

      <div className="flex gap-4">
        <Button asChild size="lg" className="font-bold uppercase tracking-wider" data-testid="button-browse-workouts">
          <Link href="/workouts">Browse Workouts</Link>
        </Button>
        <Button asChild size="lg" variant="secondary" className="font-bold uppercase tracking-wider" data-testid="button-quick-start">
          <Link href="/run">Quick Start</Link>
        </Button>
      </div>

      {/* Elevation Profile Chart */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold uppercase">Elevation Profile</h2>
          </div>
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger className="w-64" data-testid="select-route-preview">
              <SelectValue placeholder="Select a route to preview…" />
            </SelectTrigger>
            <SelectContent>
              {presets && presets.length > 0 && (
                <>
                  <div className="px-2 py-1 text-xs font-bold uppercase text-muted-foreground tracking-wider">Preset Routes</div>
                  {presets.map(w => (
                    <SelectItem key={w.id} value={String(w.id)} data-testid={`option-preset-${w.id}`}>{w.name}</SelectItem>
                  ))}
                </>
              )}
              {saved && saved.length > 0 && (
                <>
                  <div className="px-2 py-1 text-xs font-bold uppercase text-muted-foreground tracking-wider mt-1">Saved Routes</div>
                  {saved.map(w => (
                    <SelectItem key={w.id} value={String(w.id)} data-testid={`option-saved-${w.id}`}>{w.name}</SelectItem>
                  ))}
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-6">
            {!selectedWorkout ? (
              <div className="h-52 flex flex-col items-center justify-center text-muted-foreground space-y-2">
                <MountainIcon className="w-10 h-10 opacity-30" />
                <p className="text-sm font-medium">Select a route above to see its elevation profile</p>
              </div>
            ) : (
              <div>
                <div className="flex gap-6 mb-4 text-sm text-muted-foreground">
                  <span><span className="font-bold text-foreground">{formatDistance(selectedWorkout.totalDistance)} mi</span> total</span>
                  <span><span className="font-bold text-foreground">{Math.round(selectedWorkout.estimatedElevationGain).toLocaleString()} ft</span> gain</span>
                  <span><span className="font-bold text-foreground">{selectedWorkout.segments.length}</span> segments</span>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="inclineGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="mile"
                      tickFormatter={v => `${v} mi`}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={[0, 2, 4, 6, 8, 10]}
                      tickFormatter={v => `${v}%`}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                    />
                    <Tooltip
                      formatter={(v: number) => [`${v}% grade`, "Incline"]}
                      labelFormatter={v => `Mile ${v}`}
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        fontSize: "12px",
                      }}
                    />
                    {[2, 4, 6, 8].map(v => (
                      <ReferenceLine key={v} y={v} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                    ))}
                    <Area
                      type="stepAfter"
                      dataKey="incline"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2.5}
                      fill="url(#inclineGrad)"
                      dot={false}
                      activeDot={{ r: 4, fill: "hsl(var(--primary))" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                {/* Segment legend */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedWorkout.segments.map((seg, i) => (
                    <span key={i} className="text-xs bg-muted px-2 py-1 rounded font-mono">
                      {seg.startMile}–{seg.endMile}mi @ {seg.incline}% / {seg.speed}mph
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold uppercase">Recent Deployments</h2>
        <div className="space-y-3">
          {loadingSessions ? (
            <Skeleton className="h-20 w-full" />
          ) : sessions?.length ? (
            sessions.slice(-3).reverse().map(session => (
              <Card key={session.id} data-testid={`card-session-${session.id}`}>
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

function StatCard({ title, value, loading, icon }: { title: string; value: string; loading: boolean; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-3xl font-black">{value || "0"}</div>}
      </CardContent>
    </Card>
  );
}

function MountainIcon(props: React.SVGProps<SVGSVGElement>) {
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
