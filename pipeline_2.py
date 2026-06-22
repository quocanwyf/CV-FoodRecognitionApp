from classify_utils import classify_image
from yolo_utils_2 import detect_food_boxes
from utils.nutrition_utils import lookup_nutrition
from utils.portion_estimator import estimate_grams, calc_nutrition


class FoodRecognitionPipeline:
    def predict(self, pil_image, dedup_by_label=True):
        boxes = detect_food_boxes(pil_image)
        img_size = pil_image.size  # (width, height)
        detections = []

        if boxes:
            for bbox in boxes:
                crop = pil_image.crop(bbox)
                preds = classify_image(crop, top_k=3)
                detections.append({"bbox": bbox, "predictions": preds, "fallback": False})

            if dedup_by_label:
                detections = self._dedup_by_label(detections)
        else:
            preds = classify_image(pil_image, top_k=5)
            detections.append({"bbox": None, "predictions": preds, "fallback": True})

        # ── P10: gắn nutrition vào mỗi detection ──
        for det in detections:
            top_label = list(det["predictions"].keys())[0]
            nutrition_base = lookup_nutrition(top_label)
            est_g = estimate_grams(det["bbox"], img_size, nutrition_base["typical_serving_g"])
            det["nutrition"] = calc_nutrition(nutrition_base, est_g)
            det["nutrition"]["disclaimer"] = "Ước lượng — không phải đo lường chính xác"

        return detections

    @staticmethod
    def _dedup_by_label(detections):
        best_per_label = {}
        for det in detections:
            label = list(det["predictions"].keys())[0]
            conf = list(det["predictions"].values())[0]
            if label not in best_per_label or conf > list(best_per_label[label]["predictions"].values())[0]:
                best_per_label[label] = det
        return list(best_per_label.values())