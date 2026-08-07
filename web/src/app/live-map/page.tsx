"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { Map, Settings2, Play, Pause, RefreshCw, AlertTriangle, Eye, ShieldAlert, Sparkles, Navigation } from "lucide-react";

interface Road {
  id: string;
  name: string;
  road_type: string;
  speed_limit: number;
  status: string;
  start_x: number; // Mapped coordinate
  start_y: number;
  end_x: number;
  end_y: number;
  vehicle_count: number;
  avg_speed: number;
}

interface Junction {
  id: string;
  name: string;
  x: number;
  y: number;
  signal_status: "green" | "yellow" | "red" | "flashing";
}

interface Car {
  id: number;
  roadId: string;
  progress: number; // 0 to 1
  speed: number; // Progress per frame
  color: string;
}

export default function LiveMapPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const { role } = useAuth();
  const [isPlaying, setIsPlaying] = useState(true);
  const [mapMode, setMapMode] = useState<"standard" | "satellite">("standard");
  const [selectedJunction, setSelectedJunction] = useState<Junction | null>(null);
  const [selectedRoad, setSelectedRoad] = useState<Road | null>(null);
  
  // Simulation speed slider
  const [speedMultiplier, setSpeedMultiplier] = useState(1);

  // Seed coordinates mapped to 800x500 canvas coordinates
  const [roads, setRoads] = useState<Road[]>([
    { id: "r1", name: "I-90 Express", road_type: "freeway", speed_limit: 100, status: "open", start_x: 50, start_y: 100, end_x: 750, end_y: 100, vehicle_count: 240, avg_speed: 92 },
    { id: "r2", name: "Broadway Avenue", road_type: "arterial", speed_limit: 50, status: "open", start_x: 200, start_y: 50, end_x: 200, end_y: 450, vehicle_count: 85, avg_speed: 38 },
    { id: "r3", name: "Madison Street", road_type: "arterial", speed_limit: 45, status: "open", start_x: 50, start_y: 280, end_x: 750, end_y: 280, vehicle_count: 140, avg_speed: 40 },
    { id: "r4", name: "Pine Street", road_type: "local", speed_limit: 30, status: "open", start_x: 480, start_y: 50, end_x: 480, end_y: 450, vehicle_count: 28, avg_speed: 24 },
    { id: "r5", name: "Airport Parkway", road_type: "highway", speed_limit: 80, status: "open", start_x: 50, start_y: 400, end_x: 750, end_y: 400, vehicle_count: 98, avg_speed: 72 },
  ]);

  const [junctions, setJunctions] = useState<Junction[]>([
    { id: "j1", name: "Broadway & I-90", x: 200, y: 100, signal_status: "green" },
    { id: "j2", name: "Broadway & Madison", x: 200, y: 280, signal_status: "red" },
    { id: "j3", name: "Pine & Madison", x: 480, y: 280, signal_status: "green" },
    { id: "j4", name: "Airport Terminal Crossing", x: 480, y: 400, signal_status: "yellow" },
  ]);

  // Cars list
  const carsRef = useRef<Car[]>([]);

  // Initialize Cars
  useEffect(() => {
    const list: Car[] = [];
    // Generate 35 simulated cars spread out
    for (let i = 0; i < 35; i++) {
      const road = roads[Math.floor(Math.random() * roads.length)];
      list.push({
        id: i,
        roadId: road.id,
        progress: Math.random(),
        speed: (0.002 + Math.random() * 0.003) * (road.road_type === "freeway" ? 1.5 : 0.8),
        color: ["#3b82f6", "#10b981", "#ffffff", "#f59e0b", "#a855f7"][Math.floor(Math.random() * 5)],
      });
    }
    carsRef.current = list;
  }, []);

  // Simulation loop
  useEffect(() => {
    let animationId: number;
    
    const updateSimulation = () => {
      if (isPlaying) {
        // Move cars progress
        carsRef.current = carsRef.current.map((car) => {
          const road = roads.find((r) => r.id === car.roadId);
          let speedFactor = 1;
          
          if (road) {
            // Check signals - if car gets close to a junction, decelerate/stop if red signal
            const nextJunction = junctions.find((j) => {
              // Find if junction is along the road segment
              const isOnRoad = (road.start_x === j.x || road.end_x === j.x) && (road.start_y === j.y || road.end_y === j.y);
              if (!isOnRoad) return false;
              
              // Determine if car is approaching it
              // Assume vehicles move from start to end coordinate
              const distToJunc = Math.hypot(
                (road.start_x + car.progress * (road.end_x - road.start_x)) - j.x,
                (road.start_y + car.progress * (road.end_y - road.start_y)) - j.y
              );
              return distToJunc < 35 && car.progress < 0.95;
            });

            if (nextJunction) {
              if (nextJunction.signal_status === "red") {
                speedFactor = 0.05; // stop
              } else if (nextJunction.signal_status === "yellow") {
                speedFactor = 0.3; // slow down
              }
            }

            // Weather/congestion slowdown factor
            if (road.status === "congested") {
              speedFactor *= 0.4;
            }
          }

          let newProgress = car.progress + car.speed * speedMultiplier * speedFactor;
          if (newProgress >= 1) {
            newProgress = 0; // Wrap around to start of road
          }

          return { ...car, progress: newProgress };
        });
      }

      draw();
      animationId = requestAnimationFrame(updateSimulation);
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background styling
      if (mapMode === "satellite") {
        // Dark grid satellite mockup background
        ctx.fillStyle = "#020617";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, canvas.height);
          ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }
      } else {
        // Flat schematic view
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw Roads
      roads.forEach((road) => {
        ctx.beginPath();
        ctx.moveTo(road.start_x, road.start_y);
        ctx.lineTo(road.end_x, road.end_y);
        
        // Color based on status/congestion
        let strokeColor = "#1e293b"; // standard
        if (road.status === "congested") {
          strokeColor = "#ef4444"; // red warning
        } else if (road.road_type === "freeway") {
          strokeColor = "#334155";
        }
        
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = road.road_type === "freeway" ? 14 : 10;
        ctx.lineCap = "round";
        ctx.stroke();

        // Draw centerline lanes markings
        ctx.beginPath();
        ctx.moveTo(road.start_x, road.start_y);
        ctx.lineTo(road.end_x, road.end_y);
        ctx.strokeStyle = "#facc15"; // yellow lanes divider
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 8]);
        ctx.stroke();
        ctx.setLineDash([]); // Reset
        
        // Label roads
        ctx.fillStyle = "#64748b";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText(
          road.name,
          (road.start_x + road.end_x) / 2 - 30,
          (road.start_y + road.end_y) / 2 - 10
        );
      });

      // Draw Cars
      carsRef.current.forEach((car) => {
        const road = roads.find((r) => r.id === car.roadId);
        if (!road) return;

        // Calculate car position along vector
        const x = road.start_x + car.progress * (road.end_x - road.start_x);
        const y = road.start_y + car.progress * (road.end_y - road.start_y);

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = car.color;
        ctx.shadowColor = car.color;
        ctx.shadowBlur = 4;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      });

      // Draw Junctions / Signals
      junctions.forEach((j) => {
        ctx.beginPath();
        ctx.arc(j.x, j.y, 9, 0, 2 * Math.PI);
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Draw inside status dot
        ctx.beginPath();
        ctx.arc(j.x, j.y, 4, 0, 2 * Math.PI);
        const signalColors = {
          green: "#10b981",
          yellow: "#f59e0b",
          red: "#ef4444",
          flashing: "#f59e0b",
        };
        ctx.fillStyle = signalColors[j.signal_status];
        ctx.shadowColor = signalColors[j.signal_status];
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      });
    };

    updateSimulation();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isPlaying, mapMode, roads, junctions, speedMultiplier]);

  // Click handler on Canvas to select Road / Junction nodes
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked a junction
    const clickedJunc = junctions.find((j) => Math.hypot(j.x - x, j.y - y) < 18);
    if (clickedJunc) {
      setSelectedJunction(clickedJunc);
      setSelectedRoad(null);
      return;
    }

    // Check if clicked a road (distance to line segment)
    const clickedRoad = roads.find((road) => {
      // Simple projection math to check if click is near line
      const A = x - road.start_x;
      const B = y - road.start_y;
      const C = road.end_x - road.start_x;
      const D = road.end_y - road.start_y;
      
      const dot = A * C + B * D;
      const lenSq = C * C + D * D;
      let param = -1;
      if (lenSq !== 0) param = dot / lenSq;
      
      let xx, yy;
      if (param < 0) {
        xx = road.start_x;
        yy = road.start_y;
      } else if (param > 1) {
        xx = road.end_x;
        yy = road.end_y;
      } else {
        xx = road.start_x + param * C;
        yy = road.start_y + param * D;
      }
      
      const dist = Math.hypot(x - xx, y - yy);
      return dist < 12;
    });

    if (clickedRoad) {
      setSelectedRoad(clickedRoad);
      setSelectedJunction(null);
    } else {
      setSelectedRoad(null);
      setSelectedJunction(null);
    }
  };

  // Toggle Signal State (restricted check/allow for operator role or demo)
  const toggleSignal = (juncId: string, state: "green" | "yellow" | "red") => {
    const isAdminOrOperator = role === "admin" || role === "operator";
    if (!isAdminOrOperator) {
      toast({
        title: "Access Denied",
        description: "Only System Operators or Administrators can override signal configurations.",
        variant: "destructive",
      });
      return;
    }

    setJunctions((prev) =>
      prev.map((j) => {
        if (j.id === juncId) {
          // Sync update local object
          const updated = { ...j, signal_status: state };
          setSelectedJunction(updated);
          return updated;
        }
        return j;
      })
    );

    toast({
      title: "Signal Overridden",
      description: `Manually set signal state to ${state.toUpperCase()}`,
      variant: "success",
    });
  };

  // Toggle road status between open and congested
  const toggleRoadCongest = (roadId: string) => {
    const isAdminOrOperator = role === "admin" || role === "operator";
    if (!isAdminOrOperator) {
      toast({
        title: "Access Denied",
        description: "Only Operators can modify road segment blockages.",
        variant: "destructive",
      });
      return;
    }

    setRoads((prev) =>
      prev.map((r) => {
        if (r.id === roadId) {
          const nextStatus = r.status === "open" ? "congested" : "open";
          const updated = { ...r, status: nextStatus };
          setSelectedRoad(updated);
          return updated;
        }
        return r;
      })
    );

    toast({
      title: "Road Status Modified",
      description: `Segment congestion parameters updated.`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Navigation className="h-6 w-6 text-primary rotate-45" />
            Live Traffic Flow
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Simulated real-time vehicle flow. Click junctions to override signal grids.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Play/Pause */}
          <Button
            variant="outline"
            className="border-slate-800 hover:bg-slate-900"
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
            {isPlaying ? "Pause Simulation" : "Resume Flow"}
          </Button>

          {/* Map Layer Select */}
          <Select
            value={mapMode}
            onChange={(e: any) => setMapMode(e.target.value)}
            className="w-36 bg-slate-900 border-slate-800 text-xs"
          >
            <option value="standard">Schematic Flat</option>
            <option value="satellite">Dark Satellite</option>
          </Select>
        </div>
      </div>

      {/* Main Map Box Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Map view canvas */}
        <Card className="col-span-1 lg:col-span-3 bg-slate-900/60 border-slate-800 p-2 overflow-hidden flex justify-center">
          <canvas
            ref={canvasRef}
            width={800}
            height={480}
            onClick={handleCanvasClick}
            className="rounded-lg max-w-full cursor-crosshair border border-slate-800 bg-slate-950 shadow-inner"
          />
        </Card>

        {/* Side controller panel */}
        <div className="space-y-4">
          <Card className="bg-slate-900/40 border-slate-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-slate-400" />
                Network Tuning
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Simulation Velocity</span>
                  <span className="text-slate-100 font-bold">{speedMultiplier}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.5"
                  value={speedMultiplier}
                  onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary"
                />
              </div>

              <div className="border-t border-slate-800 pt-3">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-2">
                  Interactive Controls
                </span>
                <p className="text-slate-400 leading-relaxed text-[11px]">
                  Click directly on any intersection circle node (e.g. <span className="text-emerald-400 font-bold">Green</span> / <span className="text-red-400 font-bold">Red</span> signals) or street line to inspect telemetry and configure overrides.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Node Inspect Cards */}
          {selectedJunction && (
            <Card className="bg-indigo-950/20 border-indigo-500/20 animate-pulse-slow">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold flex items-center justify-between text-indigo-200">
                  <span>Junction Override</span>
                  <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded text-indigo-300">Active</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">{selectedJunction.name}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Current Light State:</span>
                  <span className="font-semibold uppercase text-slate-200">{selectedJunction.signal_status}</span>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] h-7"
                    onClick={() => toggleSignal(selectedJunction.id, "green")}
                  >
                    Set Green
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white text-[10px] h-7"
                    onClick={() => toggleSignal(selectedJunction.id, "red")}
                  >
                    Set Red
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {selectedRoad && (
            <Card className="bg-slate-900/60 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-200">{selectedRoad.name}</CardTitle>
                <CardDescription className="text-xs text-slate-400 capitalize">{selectedRoad.road_type} segment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Speed Limit:</span>
                  <span className="font-semibold text-slate-200">{selectedRoad.speed_limit} km/h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className={`font-semibold capitalize ${selectedRoad.status === "congested" ? "text-red-400" : "text-emerald-400"}`}>
                    {selectedRoad.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Speed:</span>
                  <span className="font-semibold text-slate-200">{selectedRoad.avg_speed} km/h</span>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-[10px] h-7 mt-2 border-slate-700 hover:bg-slate-900"
                  onClick={() => toggleRoadCongest(selectedRoad.id)}
                >
                  Toggle Congest Blockage
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
