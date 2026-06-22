from classify_utils import classify_image
from yolo_utils import detect_food_bbox

class FoodRecognitionPipeline:
    def predict(self, pil_image):
        bbox = detect_food_bbox(pil_image)

        if bbox is not None:
            img_for_classify = pil_image.crop(bbox)
            used_fallback = False
        else:
            img_for_classify = pil_image
            used_fallback = True

        predictions = classify_image(img_for_classify, top_k=5)

        return {
            'predictions': predictions,
            'bbox': bbox,
            'used_fallback': used_fallback
        }