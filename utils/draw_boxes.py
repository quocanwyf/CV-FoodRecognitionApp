from PIL import ImageDraw, ImageFont

COLORS = ["#FF6B6B", "#4ECDC4", "#FFD93D", "#A66CFF", "#6BCB77", "#FF922B", "#3FA7D6"]

def draw_multi_boxes(pil_image, detections):
    """
    detections: list cua dict {"bbox": (x1,y1,x2,y2) hoac None, "predictions": {label: conf, ...}}
    Tra ve PIL Image moi (khong sua anh goc) co ve het cac bbox + label + top1 confidence.
    """
    img = pil_image.copy()
    draw = ImageDraw.Draw(img)

    try:
        font = ImageFont.truetype("arial.ttf", 18)
    except Exception:
        font = ImageFont.load_default()

    for i, det in enumerate(detections):
        bbox = det.get("bbox")
        if bbox is None:
            continue
        color = COLORS[i % len(COLORS)]
        x1, y1, x2, y2 = [int(v) for v in bbox]

        draw.rectangle([x1, y1, x2, y2], outline=color, width=3)

        preds = det["predictions"]
        top1_label = list(preds.keys())[0]
        top1_conf = list(preds.values())[0]
        text = f"{top1_label} {top1_conf*100:.0f}%"

        text_bbox = draw.textbbox((x1, y1), text, font=font)
        text_h = text_bbox[3] - text_bbox[1]
        draw.rectangle([x1, y1 - text_h - 6, text_bbox[2] + 6, y1], fill=color)
        draw.text((x1 + 3, y1 - text_h - 4), text, fill="black", font=font)

    return img