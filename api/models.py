# api/models.py
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime, timezone, timedelta

from api.database import Base

# Tạo biến múi giờ Việt Nam (GMT+7)
VN_TZ = timezone(timedelta(hours=7))

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    calorie_goal = Column(Float, default=2000.0)   # mục tiêu calo/ngày (dùng ở P15)
    
    # Đã đổi sang múi giờ VN
    created_at = Column(DateTime, default=lambda: datetime.now(VN_TZ))

    meal_logs = relationship("MealLog", back_populates="user", cascade="all, delete")


class MealLog(Base):
    __tablename__ = "meal_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Thông tin món ăn
    label = Column(String, nullable=False)
    estimated_grams = Column(Float)
    calories = Column(Float)
    protein_g = Column(Float)
    carb_g = Column(Float)
    fat_g = Column(Float)

    # Metadata
    meal_type = Column(String, default="snack")  # breakfast/lunch/dinner/snack
    notes = Column(Text, default="")
    
    # Đã đổi sang múi giờ VN
    logged_at = Column(DateTime, default=lambda: datetime.now(VN_TZ))

    user = relationship("User", back_populates="meal_logs")