import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useCreateWorkout, useGetWorkout, useUpdateWorkout, getListWorkoutsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function WorkoutBuilder() {
  const [, setLocation] = useLocation();
  const { id } = useParams();
  const queryClient = useQueryClient();
  
  const isEdit = !!id;
  const { data: existing } = useGetWorkout(Number(id), { query: { enabled: isEdit }});
  const createMutation = useCreateWorkout();
  const updateMutation = useUpdateWorkout();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [segments, setSegments] = useState([{ startMile: 0, endMile: 1, incline: 5, speed: 3 }]);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description || "");
      setSegments(existing.segments);
    }
  }, [existing]);

  const addSegment = () => {
    const last = segments[segments.length - 1];
    setSegments([...segments, { startMile: last.endMile, endMile: last.endMile + 1, incline: 5, speed: 3 }]);
  };

  const updateSegment = (index: number, field: string, value: number) => {
    const newSegments = [...segments];
    if (field === "incline") value = Math.min(10, Math.max(0, value));
    (newSegments[index] as any)[field] = value;
    setSegments(newSegments);
  };

  const removeSegment = (index: number) => {
    setSegments(segments.filter((_, i) => i !== index));
  };

  const onSave = () => {
    if (!name.trim()) return;
    const data = { name, description, segments };
    
    if (isEdit) {
      updateMutation.mutate({ id: Number(id), data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWorkoutsQueryKey() });
          setLocation("/workouts");
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWorkoutsQueryKey() });
          setLocation("/workouts");
        }
      });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight">{isEdit ? "Edit Route" : "Plan New Route"}</h1>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Mission Name</Label>
          <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Summit Push" className="font-bold text-lg" />
        </div>
        <div>
          <Label>Briefing</Label>
          <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Label className="text-lg uppercase font-bold tracking-wide">Segments</Label>
          <Button type="button" variant="outline" size="sm" onClick={addSegment}><Plus className="w-4 h-4 mr-2"/> Add Segment</Button>
        </div>
        
        {segments.map((seg, i) => (
          <Card key={i}>
            <CardContent className="p-4 grid grid-cols-5 gap-4 items-end">
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Start (mi)</Label>
                <Input type="number" step="0.1" value={seg.startMile} onChange={e => updateSegment(i, 'startMile', Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">End (mi)</Label>
                <Input type="number" step="0.1" value={seg.endMile} onChange={e => updateSegment(i, 'endMile', Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Incline %</Label>
                <Input type="number" step="0.5" min="0" max="10" value={seg.incline} onChange={e => updateSegment(i, 'incline', Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase">Speed (mph)</Label>
                <Input type="number" step="0.1" value={seg.speed} onChange={e => updateSegment(i, 'speed', Number(e.target.value))} />
              </div>
              <div className="flex justify-end pb-2">
                <Button type="button" variant="ghost" size="icon" onClick={() => removeSegment(i)} disabled={segments.length === 1}>
                  <Trash className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="pt-4 border-t border-border flex justify-end gap-4">
        <Button variant="outline" onClick={() => setLocation("/workouts")}>Cancel</Button>
        <Button onClick={onSave} className="font-bold uppercase tracking-wider" disabled={!name.trim()}>Save Route</Button>
      </div>
    </div>
  );
}
