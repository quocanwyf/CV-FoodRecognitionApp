import gradio_client.utils as _gc_utils

_original_json_to_python_type = _gc_utils._json_schema_to_python_type
def _patched_json_to_python_type(schema, defs):
    if isinstance(schema, bool):
        return "Any"
    return _original_json_to_python_type(schema, defs)
_gc_utils._json_schema_to_python_type = _patched_json_to_python_type

import gradio as gr
from pathlib import Path
from pipeline_2 import FoodRecognitionPipeline

pipeline = FoodRecognitionPipeline()
EXAMPLES_DIR = Path(__file__).parent / "examples"

def predict_and_visualize(image):
    if image is None:
        return None, "Vui long upload anh"

    detections = pipeline.predict(image)

    annotations = []
    lines = []
    for i, det in enumerate(detections):
        labels = list(det["predictions"].keys())
        confs = list(det["predictions"].values())
        top1_text = f"{labels[0]} ({confs[0]*100:.0f}%)"

        if det["bbox"] is not None:
            x1, y1, x2, y2 = [int(v) for v in det["bbox"]]
            annotations.append(((x1, y1, x2, y2), top1_text))

        # predictions text
        detail = ", ".join(f"{k}: {v*100:.1f}%" for k, v in det["predictions"].items())

        # nutrition text
        n = det.get("nutrition", {})
        nutrition_text = (
            f"🔥 {n.get('calories', '?')} kcal | "
            f"~{n.get('estimated_grams', '?')}g | "
            f"P: {n.get('protein_g', '?')}g · C: {n.get('carb_g', '?')}g · F: {n.get('fat_g', '?')}g"
        )

        lines.append(
            f"**Vung {i+1}** - {detail}\n\n"
            f"&nbsp;&nbsp;&nbsp;&nbsp;{nutrition_text}\n\n"
            f"&nbsp;&nbsp;&nbsp;&nbsp;*{n.get('disclaimer', '')}*"
        )

    if detections[0]["fallback"]:
        status = "Khong phat hien vung rieng le. Phan loai toan bo anh:"
    else:
        status = f"Phat hien {len(detections)} vung mon an:"

    result_text = status + "\n\n" + "\n\n---\n\n".join(lines)
    return (image, annotations), result_text

demo = gr.Interface(
    fn=predict_and_visualize,
    inputs=gr.Image(type="pil", label="Upload anh mon an"),
    outputs=[
        gr.AnnotatedImage(label="Cac vung mon an phat hien duoc"),
        gr.Markdown(label="Ket qua chi tiet"),
    ],
    title="Food Recognition - 25 mon an (Multi-object)",
    description=(
        "Model: EfficientNet-B0 fine-tuned + YOLOv8n detection. "
        "Ho tro phat hien NHIEU mon an trong 1 anh. "
        "Test accuracy: 83.3% | F1-macro: 83.3% (tren single-label test set). "
        "25 classes: pizza, hamburger, sushi, ramen, tacos, pho, fried_rice, spring_rolls, "
        "dumplings, gyoza, ice_cream, donuts, cheesecake, chocolate_cake, waffles, caesar_salad, "
        "caprese_salad, sashimi, steak, omelette, pancakes, spaghetti_bolognese, club_sandwich, paella, takoyaki"
    ),
    examples=[str(p) for p in EXAMPLES_DIR.glob("*.jpg")][:7] if EXAMPLES_DIR.exists() else None,
)

if __name__ == "__main__":
    demo.launch()