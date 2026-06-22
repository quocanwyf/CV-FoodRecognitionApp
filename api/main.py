# api/main.py  (P13 — thêm DB + auth, giữ nguyên /predict)
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi import FastAPI, File, UploadFile, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import io

from pipeline_2 import FoodRecognitionPipeline
from api.schemas import PredictResponse, Detection, NutritionInfo
from api.database import engine
from api import models
from api.routers import auth as auth_router
from api.routers import meals as meals_router 
from api.auth import get_current_user

# ── Tạo bảng khi startup (SQLite tự tạo file nếu chưa có) ───────────────────
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Food Recognition API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth_router.router)
app.include_router(meals_router.router)   

# ── ML Pipeline ──────────────────────────────────────────────────────────────
pipeline = FoodRecognitionPipeline()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict", response_model=PredictResponse)
async def predict(file: UploadFile = File(...)):
    """
    Public endpoint — không cần auth để dễ test.
    Thêm Depends(get_current_user) nếu muốn bắt buộc login.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File phải là ảnh")

    contents = await file.read()
    try:
        image = Image.open(io.BytesIO(contents)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="Không đọc được ảnh")

    raw = pipeline.predict(image)

    detections = []
    for det in raw:
        top_label = list(det["predictions"].keys())[0]
        top_conf = list(det["predictions"].values())[0]
        n = det["nutrition"]

        detections.append(Detection(
            label=top_label,
            confidence=round(top_conf, 4),
            bbox=list(det["bbox"]) if det["bbox"] else None,
            top3=det["predictions"],
            nutrition=NutritionInfo(**n),
            fallback=det["fallback"]
        ))

    return PredictResponse(detections=detections)