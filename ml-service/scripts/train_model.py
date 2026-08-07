# scripts/train_model.py
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, mean_squared_error, r2_score

def generate_synthetic_traffic_data(num_samples=10000, random_seed=42):
    np.random.seed(random_seed)
    
    # 1. Feature Generation
    # Hour of day (0-23)
    hours = np.random.randint(0, 24, size=num_samples)
    # Day of week (0-6, 0=Monday, 6=Sunday)
    days = np.random.randint(0, 7, size=num_samples)
    # Road type: 0=local, 1=arterial, 2=highway, 3=freeway
    road_types = np.random.choice([0, 1, 2, 3], size=num_samples, p=[0.3, 0.3, 0.2, 0.2])
    # Weather conditions: 0=clear, 1=cloudy, 2=rainy, 3=foggy, 4=snowy
    weather = np.random.choice([0, 1, 2, 3, 4], size=num_samples, p=[0.5, 0.2, 0.15, 0.1, 0.05])
    # Holiday (0 or 1)
    holidays = np.random.choice([0, 1], size=num_samples, p=[0.95, 0.05])
    
    # Base speeds and lanes based on road type
    # Local: max 30 km/h, Arterial: max 50 km/h, Highway: max 80 km/h, Freeway: max 110 km/h
    base_max_speeds = np.choose(road_types, [30.0, 50.0, 80.0, 110.0])
    base_capacities = np.choose(road_types, [200, 600, 1200, 2000]) # vehicles capacity per km/lane
    
    # Vehicle count: depends heavily on hour of day (rush hours: 7-9 AM, 4-7 PM) and road type
    vehicle_counts = []
    avg_speeds = []
    
    for i in range(num_samples):
        hour = hours[i]
        day = days[i]
        road_t = road_types[i]
        is_holiday = holidays[i]
        weather_cond = weather[i]
        
        # Rush hour multipliers
        is_weekday = day < 5
        is_rush = is_weekday and ((7 <= hour <= 9) or (16 <= hour <= 19))
        
        # Calculate vehicle count base on road type and rush hours
        capacity = base_capacities[i]
        if is_rush:
            load_factor = np.random.uniform(0.7, 1.2)
        elif 22 <= hour or hour <= 5: # Night
            load_factor = np.random.uniform(0.05, 0.2)
        else: # Normal daytime
            load_factor = np.random.uniform(0.2, 0.7)
            
        if is_holiday:
            load_factor *= 0.5
            
        count = int(capacity * load_factor)
        count = max(5, count) # minimum 5 cars
        vehicle_counts.append(count)
        
        # Calculate average speed based on load factor, weather, and road limit
        max_speed = base_max_speeds[i]
        
        # Speed drop factors
        # 1. Congestion (load_factor)
        congestion_factor = 1.0 - (min(load_factor, 1.2) * 0.7) # drops up to 84% speed at max capacity
        # 2. Weather
        # clear=1.0, cloudy=0.95, rainy=0.8, foggy=0.6, snowy=0.4
        weather_multipliers = [1.0, 0.95, 0.8, 0.6, 0.4]
        weather_factor = weather_multipliers[weather_cond]
        
        speed = max_speed * congestion_factor * weather_factor * np.random.uniform(0.9, 1.1)
        speed = min(max_speed, max(5.0, speed)) # bounds
        avg_speeds.append(speed)
        
    vehicle_counts = np.array(vehicle_counts)
    avg_speeds = np.array(avg_speeds)
    
    # Compute outputs: Congestion Score, Traffic Level, Estimated Delay
    # Congestion Score (0 to 100) based on ratio of vehicle_count / road_capacity and speed drop
    # Higher vehicle counts relative to capacity and lower speeds yield higher congestion scores
    ratios = []
    for i in range(num_samples):
        ratios.append(vehicle_counts[i] / base_capacities[i])
    ratios = np.array(ratios)
    
    # Score formula
    congestion_scores = (ratios * 60.0 + (1.0 - (avg_speeds / base_max_speeds)) * 40.0)
    congestion_scores = np.clip(congestion_scores, 0.0, 100.0)
    
    # Add weather and holiday adjustments to score
    # Rain/Fog/Snow adds to subjective congestion perception
    weather_score_add = np.choose(weather, [0.0, 2.0, 8.0, 15.0, 25.0])
    congestion_scores = np.clip(congestion_scores + weather_score_add, 0.0, 100.0)
    
    # Determine Traffic Level:
    # low: < 25, moderate: 25-50, high: 50-75, severe: >= 75
    traffic_levels = []
    for score in congestion_scores:
        if score < 25.0:
            traffic_levels.append('low')
        elif score < 50.0:
            traffic_levels.append('moderate')
        elif score < 75.0:
            traffic_levels.append('high')
        else:
            traffic_levels.append('severe')
            
    # Estimated Delay Minutes (base on road length, let's assume a standard 5km road segment for normalization)
    # Delay = normal_travel_time * (free_flow_speed / actual_speed - 1)
    # Free flow speed ~ base_max_speed. We assume a 5km segment:
    estimated_delays = []
    for i in range(num_samples):
        free_flow_time = (5.0 / base_max_speeds[i]) * 60.0 # mins
        actual_time = (5.0 / avg_speeds[i]) * 60.0 # mins
        delay = max(0.0, actual_time - free_flow_time)
        # Cap delays to something realistic, e.g. 45 mins max for a 5km segment
        estimated_delays.append(int(min(45, delay)))
        
    df = pd.DataFrame({
        'vehicle_count': vehicle_counts,
        'avg_speed': avg_speeds,
        'weather': weather,
        'hour': hours,
        'day_of_week': days,
        'road_type': road_types,
        'is_holiday': holidays,
        'congestion_score': congestion_scores,
        'traffic_level': traffic_levels,
        'estimated_delay': estimated_delays
    })
    
    return df

def train_and_save_models():
    print("Generating synthetic traffic training data...")
    df = generate_synthetic_traffic_data(num_samples=12000)
    
    # Features matrix
    X = df[['vehicle_count', 'avg_speed', 'weather', 'hour', 'day_of_week', 'road_type', 'is_holiday']]
    
    # Targets
    y_class = df['traffic_level']
    y_reg_score = df['congestion_score']
    y_reg_delay = df['estimated_delay']
    
    # Split
    X_train, X_test, y_class_train, y_class_test = train_test_split(X, y_class, test_size=0.2, random_state=42)
    _, _, y_score_train, y_score_test = train_test_split(X, y_reg_score, test_size=0.2, random_state=42)
    _, _, y_delay_train, y_delay_test = train_test_split(X, y_reg_delay, test_size=0.2, random_state=42)
    
    print("\nTraining Random Forest Classifier for Traffic Level...")
    classifier = RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42)
    classifier.fit(X_train, y_class_train)
    
    class_preds = classifier.predict(X_test)
    acc = accuracy_score(y_class_test, class_preds)
    print(f"Classifier Accuracy: {acc * 100:.2f}%")
    
    print("\nTraining Random Forest Regressor for Congestion Score...")
    score_regressor = RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42)
    score_regressor.fit(X_train, y_score_train)
    
    score_preds = score_regressor.predict(X_test)
    score_rmse = np.sqrt(mean_squared_error(y_score_test, score_preds))
    score_r2 = r2_score(y_score_test, score_preds)
    print(f"Congestion Score Regressor - RMSE: {score_rmse:.2f}, R2: {score_r2:.4f}")
    
    print("\nTraining Random Forest Regressor for Estimated Delay...")
    delay_regressor = RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42)
    delay_regressor.fit(X_train, y_delay_train)
    
    delay_preds = delay_regressor.predict(X_test)
    delay_rmse = np.sqrt(mean_squared_error(y_delay_test, delay_preds))
    delay_r2 = r2_score(y_delay_test, delay_preds)
    print(f"Estimated Delay Regressor - RMSE: {delay_rmse:.2f} mins, R2: {delay_r2:.4f}")
    
    # Save the models
    models_dir = os.path.join(os.path.dirname(__file__), '..', 'app', 'models')
    os.makedirs(models_dir, exist_ok=True)
    
    classifier_path = os.path.join(models_dir, 'traffic_classifier.joblib')
    score_reg_path = os.path.join(models_dir, 'traffic_score_regressor.joblib')
    delay_reg_path = os.path.join(models_dir, 'traffic_delay_regressor.joblib')
    
    joblib.dump(classifier, classifier_path)
    joblib.dump(score_regressor, score_reg_path)
    joblib.dump(delay_regressor, delay_reg_path)
    
    print(f"\nModels successfully saved to: {os.path.abspath(models_dir)}")
    print("- traffic_classifier.joblib")
    print("- traffic_score_regressor.joblib")
    print("- traffic_delay_regressor.joblib")

if __name__ == '__main__':
    train_and_save_models()
