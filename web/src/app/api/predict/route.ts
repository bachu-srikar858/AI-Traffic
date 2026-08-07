import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { predictionInputSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // 1. Validate payload against Zod Schema
    const result = predictionInputSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid payload parameters", details: result.error.format() },
        { status: 400 }
      );
    }
    
    const payload = result.data;
    const mlApiUrl = process.env.ML_API_URL || "http://localhost:8000";
    let predictionResult;
    let fallbackMode = false;

    // 2. Call the Machine Learning Service
    try {
      const response = await fetch(`${mlApiUrl}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000), // 5 seconds timeout
      });

      if (response.ok) {
        predictionResult = await response.json();
      } else {
        console.warn(`ML Service returned status ${response.status}. Using local heuristic fallback.`);
        fallbackMode = true;
      }
    } catch (e) {
      console.warn("Could not connect to ML Service. Using local heuristic fallback. Detail:", e);
      fallbackMode = true;
    }

    // 3. Fallback Heuristics Calculation if ML microservice is unreachable
    if (fallbackMode || !predictionResult) {
      const capacities = [200, 600, 1200, 2000];
      const baseMaxSpeeds = [30.0, 50.0, 80.0, 110.0];
      
      const capacity = capacities[payload.road_type] || 600;
      const maxSpeed = baseMaxSpeeds[payload.road_type] || 50.0;
      
      const ratio = payload.vehicle_count / capacity;
      const speedDrop = maxSpeed > 0 ? 1.0 - (payload.avg_speed / maxSpeed) : 0.5;
      
      const rawScore = (ratio * 60.0) + (speedDrop * 40.0);
      const weatherAdds = [0.0, 2.0, 8.0, 15.0, 25.0];
      const weatherAdd = weatherAdds[payload.weather] || 0.0;
      
      const score = Math.min(100.0, Math.max(0.0, rawScore + weatherAdd));
      
      let level: "low" | "moderate" | "high" | "severe" = "low";
      if (score >= 75.0) level = "severe";
      else if (score >= 50.0) level = "high";
      else if (score >= 25.0) level = "moderate";
      
      const freeFlowTime = (5.0 / maxSpeed) * 60.0;
      const actualTime = (5.0 / Math.max(2.0, payload.avg_speed)) * 60.0;
      const delay = Math.min(45, Math.max(0, Math.round(actualTime - freeFlowTime)));
      
      const confidence = Math.min(98.0, Math.max(62.0, 90.0 - Math.abs(ratio - 0.5) * 20.0));

      predictionResult = {
        traffic_level: level,
        congestion_score: parseFloat(score.toFixed(2)),
        estimated_delay: delay,
        confidence_score: parseFloat(confidence.toFixed(2)),
      };
    }

    // 4. Save prediction record to database (using service role bypass for system predictions log)
    const supabaseAdmin = getServiceSupabase();
    
    // We assume road_id is passed in headers or body if available.
    // If not, we look up a random road or default to a seeded one for demo completeness
    const roadId = req.headers.get("x-road-id") || "11111111-1111-1111-1111-111111111111";

    const { data: dbInsert, error: dbError } = await supabaseAdmin
      .from("predictions")
      .insert({
        road_id: roadId,
        predicted_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour projection
        traffic_level: predictionResult.traffic_level,
        congestion_score: predictionResult.congestion_score,
        estimated_delay_mins: predictionResult.estimated_delay,
        confidence_score: predictionResult.confidence_score,
      })
      .select()
      .single();

    if (dbError) {
      console.error("Failed to write prediction logs to Supabase:", dbError.message);
    }

    return NextResponse.json({
      success: true,
      data: predictionResult,
      db_logged: !!dbInsert,
      fallback: fallbackMode,
    });
  } catch (error: any) {
    console.error("API Prediction Route Exception:", error);
    return NextResponse.json(
      { error: "Internal Server Error", message: error.message || "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
