from pathlib import Path
import torch
from torchvision.ops import nms
from ultralytics import YOLO

BASE_DIR = Path(__file__).parent
FOOD_CLASS_IDS = {46, 47, 48, 49, 50, 51, 52, 53, 54, 55}

_yolo = None

def load_yolo():
    global _yolo
    if _yolo is None:
        _yolo = YOLO(str(BASE_DIR / "models" / "yolov8n.pt"))
    return _yolo

def detect_food_boxes(pil_image, conf_threshold=0.25, iou_threshold=0.45, padding_ratio=0.08):
    """
    Tra ve list TAT CA bbox food detect duoc, da qua NMS rieng (khong phu thuoc
    NMS noi bo cua YOLO, de kiem soat duplicate box giua cac food class khac nhau).
    """
    model = load_yolo()
    results = model(pil_image, verbose=False, conf=conf_threshold)[0]

    raw_boxes, raw_scores, raw_coords = [], [], []
    for box in results.boxes:
        cls_id = int(box.cls[0])
        conf = float(box.conf[0])
        if cls_id in FOOD_CLASS_IDS:
            xyxy = box.xyxy[0].cpu()
            raw_coords.append(xyxy)
            raw_scores.append(conf)

    if not raw_coords:
        return []

    coords_tensor = torch.stack(raw_coords)
    scores_tensor = torch.tensor(raw_scores)

    # NMS rieng: loai box trung lap (cung mon bi detect 2 lan)
    keep_idx = nms(coords_tensor, scores_tensor, iou_threshold)

    boxes = []
    for idx in keep_idx:
        x1, y1, x2, y2 = coords_tensor[idx].numpy()
        conf = float(scores_tensor[idx])
        w, h = x2 - x1, y2 - y1
        pad_x, pad_y = w * padding_ratio, h * padding_ratio
        bbox = (
            max(0, x1 - pad_x), max(0, y1 - pad_y),
            x2 + pad_x, y2 + pad_y
        )
        boxes.append((bbox, conf))

    boxes.sort(key=lambda b: -b[1])
    return [b[0] for b in boxes]