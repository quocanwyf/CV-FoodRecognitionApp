def estimate_grams(bbox, image_size, typical_serving_g, scale_factor=2.5):
    """
    bbox: (x1, y1, x2, y2) hoặc None (fallback case)
    image_size: (width, height) của PIL image gốc
    """
    if bbox is None:
        # Fallback: không có bbox → dùng typical_serving_g làm mặc định
        return typical_serving_g

    x1, y1, x2, y2 = bbox
    img_w, img_h = image_size

    bbox_area = (x2 - x1) * (y2 - y1)
    img_area = img_w * img_h

    if img_area == 0:
        return typical_serving_g

    ratio = bbox_area / img_area
    estimated = typical_serving_g * ratio * scale_factor
    return round(max(20, min(estimated, 800)), 1)


def calc_nutrition(nutrition_base: dict, estimated_grams: float) -> dict:
    factor = estimated_grams / 100.0
    return {
        "estimated_grams": estimated_grams,
        "calories": round(nutrition_base["calories_per_100g"] * factor, 1),
        "protein_g": round(nutrition_base["protein_g"] * factor, 1),
        "carb_g": round(nutrition_base["carb_g"] * factor, 1),
        "fat_g": round(nutrition_base["fat_g"] * factor, 1),
    }