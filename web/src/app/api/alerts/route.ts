import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";
import { alertCreateSchema } from "@/lib/validation";

// GET /api/alerts - Retrieve active or all notifications/incidents
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "active";
    const severity = searchParams.get("severity");

    const supabaseAdmin = getServiceSupabase();
    let dbQuery = supabaseAdmin.from("alerts").select(`
      *,
      roads(name)
    `);

    if (status !== "all") {
      dbQuery = dbQuery.eq("status", status);
    }
    if (severity) {
      dbQuery = dbQuery.eq("severity", severity);
    }

    dbQuery = dbQuery.order("created_at", { ascending: false });

    const { data: alerts, error } = await dbQuery;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const formattedAlerts = (alerts || []).map((alert: any) => ({
      id: alert.id,
      road_id: alert.road_id,
      road_name: alert.roads ? alert.roads.name : "System-wide",
      type: alert.type,
      severity: alert.severity,
      message: alert.message,
      status: alert.status,
      created_at: alert.created_at,
      resolved_at: alert.resolved_at
    }));

    return NextResponse.json({ success: true, data: formattedAlerts });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal Server Error", message: error.message }, { status: 500 });
  }
}

// POST /api/alerts - Create custom notification alerts
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = alertCreateSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: "Invalid payload parameters", details: result.error.format() }, { status: 400 });
    }

    const payload = result.data;
    const supabaseAdmin = getServiceSupabase();

    const { data: newAlert, error } = await supabaseAdmin
      .from("alerts")
      .insert({
        road_id: payload.road_id || null,
        type: payload.type,
        severity: payload.severity,
        message: payload.message,
        status: "active"
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: newAlert });
  } catch (error: any) {
    return NextResponse.json({ error: "Internal Server Error", message: error.message }, { status: 500 });
  }
}
