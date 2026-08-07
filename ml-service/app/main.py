# app/main.py
import os
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.schemas import PredictionInput, PredictionOutput

app = FastAPI(
    title="AI Traffic Prediction Service",
    description="Machine Learning service to predict traffic congestion levels and delays.",
    version="1.0.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths for models
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
CLASSIFIER_PATH = os.path.join(MODELS_DIR, "traffic_classifier.joblib")
SCORE_REG_PATH = os.path.join(MODELS_DIR, "traffic_score_regressor.joblib")
DELAY_REG_PATH = os.path.join(MODELS_DIR, "traffic_delay_regressor.joblib")

# Global variables for models
classifier = None
score_regressor = None
delay_regressor = None

def load_models():
    global classifier, score_regressor, delay_regressor
    try:
        if os.path.exists(CLASSIFIER_PATH) and os.path.exists(SCORE_REG_PATH) and os.path.exists(DELAY_REG_PATH):
            classifier = joblib.load(CLASSIFIER_PATH)
            score_regressor = joblib.load(SCORE_REG_PATH)
            delay_regressor = joblib.load(DELAY_REG_PATH)
            print("Successfully loaded ML models from disk.")
        else:
            print("ML model files not found on disk. Server will operate in HEURISTIC fallback mode.")
    except Exception as e:
        print(f"Error loading models: {e}. Starting in fallback mode.")

@app.on_event("startup")
async def startup_event():
    load_models()

@app.get("/health")
def health_check():
    models_loaded = (classifier is not None and score_regressor is not None and delay_regressor is not None)
    return {
        "status": "healthy",
        "mode": "ml" if models_loaded else "heuristic",
        "models_loaded": models_loaded
    }

@app.post("/predict", response_model=PredictionOutput)
def predict_congestion(payload: PredictionInput):
    global classifier, score_regressor, delay_regressor
    
    # Try reloading models if they are not loaded yet
    if classifier is None:
        load_models()
        
    # Prepare input features as a pandas DataFrame matching column names in training
    feature_dict = {
        'vehicle_count': [payload.vehicle_count],
        'avg_speed': [payload.avg_speed],
        'weather': [payload.weather],
        'hour': [payload.hour],
        'day_of_week': [payload.day_of_week],
        'road_type': [payload.road_type],
        'is_holiday': [payload.is_holiday]
    }
    df_features = pd.DataFrame(feature_dict)
    
    # Check if models are loaded for actual predictions
    if classifier is not None and score_regressor is not None and delay_regressor is not None:
        try:
            # Predict Traffic Level
            pred_level = classifier.predict(df_features)[0]
            
            # Predict Congestion Score (0 to 100)
            pred_score = float(score_regressor.predict(df_features)[0])
            pred_score = min(100.0, max(0.0, pred_score))
            
            # Predict Delay Minutes
            pred_delay = int(round(delay_regressor.predict(df_features)[0]))
            pred_delay = max(0, pred_delay)
            
            # Calculate Confidence Score based on class probabilities
            probs = classifier.predict_proba(df_features)[0]
            confidence = float(np.max(probs) * 100.0)
            
            return PredictionOutput(
                traffic_level=pred_level,
                congestion_score=round(pred_score, 2),
                estimated_delay=pred_delay,
                confidence_score=round(confidence, 2)
            )
        except Exception as e:
            # If prediction fails, fall back to heuristic
            print(f"Prediction execution failed: {e}. Falling back to heuristic.")
            
    # --- HEURISTIC FALLBACK ALGORITHM ---
    # (Matches data relationships in training generator for seamless fallback responses)
    # base road capacities: local=200, arterial=600, highway=1200, freeway=2000
    capacities = [200, 600, 1200, 2000]
    base_max_speeds = [30.0, 50.0, 80.0, 110.0]
    
    capacity = capacities[payload.road_type]
    max_speed = base_max_speeds[payload.road_type]
    
    ratio = payload.vehicle_count / capacity
    speed_drop = 1.0 - (payload.avg_speed / max_speed) if max_speed > 0 else 0.5
    
    # Calculate synthetic score
    raw_score = (ratio * 60.0) + (speed_drop * 40.0)
    weather_adds = [0.0, 2.0, 8.0, 15.0, 25.0]
    weather_add = weather_adds[payload.weather] if payload.weather < len(weather_adds) else 0.0
    
    score = min(100.0, max(0.0, raw_score + weather_add))
    
    if score < 25.0:
        level = 'low'
    elif score < 50.0:
        level = 'moderate'
    elif score < 75.0:
        level = 'high'
    else:
        level = 'severe'
        
    # Standard travel time calculation for 5km road
    free_flow_time = (5.0 / max_speed) * 60.0
    actual_time = (5.0 / max(2.0, payload.avg_speed)) * 60.0
    delay = int(min(45, max(0.0, actual_time - free_flow_time)))
    
    # Mock a confidence score
    confidence = 90.0 - (abs(ratio - 0.5) * 20.0)
    confidence = min(99.0, max(60.0, confidence))
    
    return PredictionOutput(
        traffic_level=level,
        congestion_score=round(score, 2),
        estimated_delay=delay,
        confidence_score=round(confidence, 2)
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main.py", host="0.0.0.0", port=8000, reload=True)
