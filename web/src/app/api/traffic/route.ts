import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";

// GET /api/traffic - Fetch all roads with pagination, filtering and sorting
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const roadType = searchParams.get("road_type");
    const status = searchParams.get("status");
    const query = searchParams.get("query");
    
    const supabaseAdmin = getServiceSupabase();
    let dbQuery = supabaseAdmin.from("roads").select(`
      *,
      traffic_data(vehicle_count, avg_speed, density, congestion_level, recorded_at)
    `);

    // Filtering
    if (roadType) {
      dbQuery = dbQuery.eq("road_type", roadType);
    }
    if (status) {
      dbQuery = dbQuery.eq("status", status);
    }
    if (query) {
      dbQuery = dbQuery.ilike("name", `%${query}%`);
    }

    // Sort by road name as default
    dbQuery = dbQuery.order("name", { ascending: true });

    const { data: roads, error } = await dbQuery;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Attach latest traffic feed data to each road record
    const formattedRoads = (roads || []).map((road: any) => {
      const sortedFeeds = road.traffic_data?.sort(
        (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
      );
      const latestFeed = sortedFeeds && sortedFeeds.length > 0 ? sortedFeeds[0] : null;
      
      return {
        id: road.id,
        name: road.name,
        road_type: road.road_type,
        speed_limit: road.speed_limit,
        length_km: road.length_km,
        lanes: road.lanes,
        status: road.status,
        start_coord: road.start_coord,
        end_coord: road.end_coord,
        latest_traffic: latestFeed ? {
          vehicle_count: latestFeed.vehicle_count,
          avg_speed: latestFeed.avg_speed,
          density: latestFeed.density,
          congestion_level: latestFeed.congestion_level,
          recorded_at: latestFeed.recorded_at
        } : null
      };
    });

    return NextResponse.json({ success: true, data: formattedRoads });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal Server Error", message: error.message }, { status: 500 });
  }
}

// POST /api/traffic - Insert new real-time traffic feed metric for a road segment
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { road_id, vehicle_count, avg_speed } = body;

    if (!road_id || vehicle_count === undefined || avg_speed === undefined) {
      return NextResponse.json({ error: "Missing required fields: road_id, vehicle_count, avg_speed" }, { status: 400 });
    }

    const supabaseAdmin = getServiceSupabase();
    
    // Look up road details
    const { data: road, error: roadErr } = await supabaseAdmin
      .from("roads")
      .select("length_km")
      .eq("id", road_id)
      .single();

    if (roadErr || !road) {
      return NextResponse.json({ error: "Road segment not found" }, { status: 404 });
    }

    // Calculate density (vehicles/km)
    const density = vehicle_count / road.length_km;

    // Determine congestion level categories based on density density rules
    let level: "low" | "moderate" | "high" | "severe" = "low";
    if (density > 100) {
      level = "severe";
    } else if (density > 60) {
      level = "high";
    } else if (density > 25) {
      level = "moderate";
    }

    // Insert feed log
    const { data: newFeed, error: feedErr } = await supabaseAdmin
      .from("traffic_data")
      .insert({
        road_id,
        vehicle_count,
        avg_speed,
        density: parseFloat(density.toFixed(2)),
        congestion_level: level
      })
      .select()
      .single();

    if (feedErr) {
      return NextResponse.json({ error: feedErr.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: newFeed });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal Server Error", message: error.message }, { status: 500 });
  }
}
