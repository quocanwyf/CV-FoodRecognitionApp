# api/routers/meals.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone, timedelta

from api.database import get_db
from api import models
from api.auth import get_current_user
import json
from pathlib import Path
from sqlalchemy import func 
import random

router = APIRouter(prefix="/meals", tags=["meals"])

# Load nutrition DB một lần
_DB_PATH = Path(__file__).parent.parent.parent / "data" / "nutrition_db.json"
with open(_DB_PATH, encoding="utf-8") as f:
    NUTRITION_DB = json.load(f)


class FoodItem(BaseModel):
    key: str
    label: str
    calories_per_100g: float
    protein_g: float
    carb_g: float
    fat_g: float
    typical_serving_g: float


# ── Schemas ──────────────────────────────────────────────────────────────────
class MealLogCreate(BaseModel):
    label: str
    calories: float
    protein_g: float
    carb_g: float
    fat_g: float
    estimated_grams: Optional[float] = None
    meal_type: Optional[str] = "snack"
    notes: Optional[str] = ""


class MealLogOut(BaseModel):
    id: int
    label: str
    calories: float
    protein_g: float
    carb_g: float
    fat_g: float
    estimated_grams: Optional[float]
    meal_type: str
    notes: str
    logged_at: datetime

    class Config:
        from_attributes = True


# ── Endpoints ────────────────────────────────────────────────────────────────
@router.post("", response_model=MealLogOut, status_code=201)
def log_meal(
    body: MealLogCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    meal = models.MealLog(
        user_id=current_user.id,
        label=body.label,
        calories=body.calories,
        protein_g=body.protein_g,
        carb_g=body.carb_g,
        fat_g=body.fat_g,
        estimated_grams=body.estimated_grams,
        meal_type=body.meal_type,
        notes=body.notes,
    )
    db.add(meal)
    db.commit()
    db.refresh(meal)
    return meal


@router.get("", response_model=list[MealLogOut])
def get_meals(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.MealLog)
        .filter(models.MealLog.user_id == current_user.id)
        .order_by(models.MealLog.logged_at.desc())
        .all()
    )


@router.delete("/{meal_id}", status_code=204)
def delete_meal(
    meal_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    meal = (
        db.query(models.MealLog)
        .filter(models.MealLog.id == meal_id, models.MealLog.user_id == current_user.id)
        .first()
    )
    if not meal:
        raise HTTPException(status_code=404, detail="Không tìm thấy bữa ăn")
    db.delete(meal)
    db.commit()


@router.get("/foods", response_model=list[FoodItem])
def list_foods():
    """Trả danh sách món từ nutrition_db.json — public, không cần auth."""
    return [
        FoodItem(
            key=k,
            label=k.replace("_", " ").title(),
            **v
        )
        for k, v in NUTRITION_DB.items()
    ]

@router.get("/stats")
def get_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Trả về tổng calo/macro theo từng ngày trong 7 ngày gần nhất."""
    VN_TZ = timezone(timedelta(hours=7))
    
    # Lấy giờ VN hiện tại trừ đi 6 ngày
    seven_days_ago = datetime.now(VN_TZ) - timedelta(days=6)

    rows = (
        db.query(
            func.date(models.MealLog.logged_at).label("day"),
            func.sum(models.MealLog.calories).label("calories"),
            func.sum(models.MealLog.protein_g).label("protein_g"),
            func.sum(models.MealLog.carb_g).label("carb_g"),
            func.sum(models.MealLog.fat_g).label("fat_g"),
        )
        .filter(
            models.MealLog.user_id == current_user.id,
            models.MealLog.logged_at >= seven_days_ago,
        )
        .group_by(func.date(models.MealLog.logged_at))
        .order_by(func.date(models.MealLog.logged_at))
        .all()
    )

    return {
        "calorie_goal": current_user.calorie_goal,
        "daily": [
            {
                "day": str(r.day),          # "2026-06-22"
                "calories": round(r.calories or 0, 1),
                "protein_g": round(r.protein_g or 0, 1),
                "carb_g": round(r.carb_g or 0, 1),
                "fat_g": round(r.fat_g or 0, 1),
            }
            for r in rows
        ],
    }


@router.get("/recommendations")
def get_recommendations(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Gợi ý món ăn dựa trên lượng Macro và Calo đã nạp hôm nay"""
    VN_TZ = timezone(timedelta(hours=7))
    # Lấy mốc 0h00 sáng nay
    today_start = datetime.now(VN_TZ).replace(hour=0, minute=0, second=0, microsecond=0)

    # Lấy các món đã ăn hôm nay
    today_logs = db.query(models.MealLog).filter(
        models.MealLog.user_id == current_user.id,
        models.MealLog.logged_at >= today_start
    ).all()

    total_calo = sum(m.calories for m in today_logs)
    total_protein = sum(m.protein_g for m in today_logs)
    goal = current_user.calorie_goal

    # Chuyển NUTRITION_DB thành danh sách
    all_foods = [{"key": k, "label": k.replace("_", " ").title(), **v} for k, v in NUTRITION_DB.items()]

    # --- RULE-BASED ENGINE ---
    # Luật 1: Đã vượt quá 100% Calo -> Cảnh báo đỏ, chỉ gợi ý đồ uống/món zero calo
    if total_calo >= goal:
        message = "⚠️ Cảnh báo: Bạn đã vượt mục tiêu Calo hôm nay! Để giữ form, hãy tạm dừng nạp năng lượng hoặc chỉ dùng các món cực nhẹ."
        # Chỉ lọc ra các món siêu ít calo (dưới 30 kcal/100g, ví dụ: rau xanh, trà, nước lọc)
        filtered_foods = [f for f in all_foods if f["calories_per_100g"] < 30]

    # Luật 2: Đã ăn > 85% mục tiêu Calo -> Nhắc nhở hãm phanh
    elif total_calo >= goal * 0.85:
        message = "Bạn sắp chạm ngưỡng Calo hôm nay. Ưu tiên các món ăn nhẹ, ít năng lượng để cắt nét hiệu quả nhé."
        filtered_foods = [f for f in all_foods if f["calories_per_100g"] < 100]
        
    # Luật 3: Thiếu đạm nghiêm trọng (dưới 100g) -> Gợi ý nạp đạm "thô"
    elif total_protein < 100: 
        message = "Lượng Protein hôm nay hơi thấp. Hãy nạp thêm đạm để phục hồi và phát triển cơ bắp sau buổi tập."
        # Ưu tiên các món giàu đạm (>= 15g protein/100g)
        filtered_foods = [f for f in all_foods if f["protein_g"] >= 15]
        
    # Luật 4: Calo và Đạm đều ổn định -> Gợi ý Carb tốt
    else:
        message = "Macro hôm nay đang rất cân bằng! Bạn có thể nạp thêm một chút carb hấp thu chậm để dự trữ năng lượng."
        filtered_foods = [f for f in all_foods if f["carb_g"] > 15 and f["calories_per_100g"] < 350]

    # Tránh lỗi nếu list bị rỗng
    if not filtered_foods:
        filtered_foods = all_foods

    # Random 3 món để user không bị nhàm chán mỗi khi F5
    suggestions = random.sample(filtered_foods, min(3, len(filtered_foods)))

    return {
        "message": message,
        "suggestions": suggestions
    }