import json

_DB = None

def load_nutrition_db(path="data/nutrition_db.json"):
    global _DB
    if _DB is None:
        with open(path) as f:
            _DB = json.load(f)
    return _DB

def lookup_nutrition(label: str) -> dict:
    db = load_nutrition_db()
    key = label.lower().replace(" ", "_")
    return db.get(key, {
        "calories_per_100g": 200,
        "protein_g": 5,
        "carb_g": 25,
        "fat_g": 8,
        "typical_serving_g": 150
    })