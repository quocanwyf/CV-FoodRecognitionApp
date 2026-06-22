from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).parent
FOOD_CLASS_IDS = {46, 47, 48, 49, 50, 51, 52, 53, 54, 55}

_yolo = None

def load_yolo():
    global _yolo
    if _yolo is None:
        _yolo = YOLO(str(BASE_DIR / 'models' / 'yolov8n.pt'))
    return _yolo

def detect_food_bbox(pil_image, conf_threshold=0.25, padding_ratio=0.15):
    model = load_yolo()
    results = model(pil_image, verbose=False)[0]

    best_box, best_conf = None, 0
    for box in results.boxes:
        cls_id = int(box.cls[0])
        conf = float(box.conf[0])
        if cls_id in FOOD_CLASS_IDS and conf >= conf_threshold and conf > best_conf:
            best_box = box.xyxy[0].cpu().numpy()
            best_conf = conf

    if best_box is None:
        return None

    x1, y1, x2, y2 = best_box
    w, h = x2 - x1, y2 - y1
    pad_x, pad_y = w * padding_ratio, h * padding_ratio
    return (max(0, x1 - pad_x), max(0, y1 - pad_y), x2 + pad_x, y2 + pad_y)