# tests/test_model.py
import unittest
import sys
import os

# Add parent directory to path so we can import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.schemas import PredictionInput
from app.main import predict_congestion

class TestTrafficMLService(unittest.TestCase):
    
    def setUp(self):
        # Sample payload parameters
        self.sample_input = {
            "vehicle_count": 800,
            "avg_speed": 60.0,
            "weather": 0,
            "hour": 8,
            "day_of_week": 1,
            "road_type": 2,
            "is_holiday": 0
        }

    def test_schema_parsing(self):
        """Verify that Pydantic properly parses valid prediction parameters."""
        payload = PredictionInput(**self.sample_input)
        self.assertEqual(payload.vehicle_count, 800)
        self.assertEqual(payload.avg_speed, 60.0)
        self.assertEqual(payload.weather, 0)
        self.assertEqual(payload.road_type, 2)

    def test_fallback_heuristic_logic(self):
        """Confirm that fallback calculations yield valid traffic category levels and positive delays."""
        payload = PredictionInput(**self.sample_input)
        result = predict_congestion(payload)
        
        # Verify result contains the expected attributes
        self.assertIn(result.traffic_level, ["low", "moderate", "high", "severe"])
        self.assertGreaterEqual(result.congestion_score, 0.0)
        self.assertLessEqual(result.congestion_score, 100.0)
        self.assertGreaterEqual(result.estimated_delay, 0)
        self.assertGreaterEqual(result.confidence_score, 50.0)

    def test_severe_congestion_scenarios(self):
        """Verify high vehicle count with low speeds results in high or severe congestion."""
        congested_payload = PredictionInput(
            vehicle_count=2200, # Near max capacity for freeway
            avg_speed=12.0,      # Extremely slow
            weather=3,           # Foggy conditions
            hour=17,
            day_of_week=2,
            road_type=3,         # Freeway
            is_holiday=0
        )
        result = predict_congestion(congested_payload)
        self.assertIn(result.traffic_level, ["high", "severe"])
        self.assertGreaterEqual(result.congestion_score, 75.0)
        self.assertGreater(result.estimated_delay, 15)

if __name__ == '__main__':
    unittest.main()
