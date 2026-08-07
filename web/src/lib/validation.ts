import { z } from "zod";

export const predictionInputSchema = z.object({
  vehicle_count: z.number().int().nonnegative("Vehicle count must be a non-negative integer"),
  avg_speed: z.number().nonnegative("Average speed must be non-negative"),
  weather: z.number().int().min(0).max(4, "Weather value must be between 0 and 4"),
  hour: z.number().int().min(0).max(23, "Hour must be between 0 and 23"),
  day_of_week: z.number().int().min(0).max(6, "Day of week must be between 0 (Mon) and 6 (Sun)"),
  road_type: z.number().int().min(0).max(3, "Road type must be between 0 and 3"),
  is_holiday: z.number().int().min(0).max(1).default(0),
});

export const incidentReportSchema = z.object({
  road_id: z.string().uuid("Please select a valid road"),
  description: z.string().min(5, "Description must be at least 5 characters long"),
  severity: z.enum(["minor", "moderate", "major", "critical"]),
});

export const roadConfigSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  road_type: z.enum(["highway", "arterial", "local", "freeway"]),
  speed_limit: z.number().int().positive("Speed limit must be a positive integer"),
  length_km: z.number().positive("Length must be a positive number"),
  lanes: z.number().int().positive("Lanes must be a positive integer"),
  status: z.enum(["open", "congested", "closed"]),
});

export const alertCreateSchema = z.object({
  road_id: z.string().uuid().optional().nullable(),
  type: z.enum(["congestion", "accident", "weather", "construction", "general"]),
  severity: z.enum(["info", "warning", "critical"]),
  message: z.string().min(3, "Message must be at least 3 characters long"),
});
