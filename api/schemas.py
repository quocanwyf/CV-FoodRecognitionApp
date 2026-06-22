# api/schemas.py
from pydantic import BaseModel
from typing import Optional

class NutritionInfo(BaseModel):
    estimated_grams: float
    calories: float
    protein_g: float
    carb_g: float
    fat_g: float
    disclaimer: str

class Detection(BaseModel):
    label: str
    confidence: float
    bbox: Optional[list[float]]   # [x1, y1, x2, y2] hoặc null (fallback)
    top3: dict[str, float]        # {label: conf, ...}
    nutrition: NutritionInfo
    fallback: bool

class PredictResponse(BaseModel):
    detections: list[Detection]