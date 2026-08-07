# app/schemas.py
from pydantic import BaseModel, Field

class PredictionInput(BaseModel):
    vehicle_count: int = Field(..., ge=0, description="Number of active vehicles on the segment")
    avg_speed: float = Field(..., ge=0.0, description="Average speed of vehicles in km/h")
    weather: int = Field(..., ge=0, le=4, description="Weather condition (0: clear, 1: cloudy, 2: rainy, 3: foggy, 4: snowy)")
    hour: int = Field(..., ge=0, le=23, description="Hour of day (0-23)")
    day_of_week: int = Field(..., ge=0, le=6, description="Day of the week (0: Monday, 6: Sunday)")
    road_type: int = Field(..., ge=0, le=3, description="Road type (0: local, 1: arterial, 2: highway, 3: freeway)")
    is_holiday: int = Field(0, ge=0, le=1, description="Is it a holiday (0: No, 1: Yes)")

class PredictionOutput(BaseModel):
    traffic_level: str = Field(..., description="Predicted traffic level (low, moderate, high, severe)")
    congestion_score: float = Field(..., description="Predicted congestion score (0 to 100)")
    estimated_delay: int = Field(..., description="Estimated delay in minutes")
    confidence_score: float = Field(..., description="Model prediction confidence score (percentage)")
