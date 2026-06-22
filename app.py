import gradio as gr
from PIL import Image, ImageDraw
from pathlib import Path
from pipeline import FoodRecognitionPipeline

pipeline = FoodRecognitionPipeline()
EXAMPLES_DIR = Path(__file__).parent / 'examples'

def predict_and_visualize(image):
    if image is None:
        return None, None, "Vui lòng upload ảnh"

    result = pipeline.predict(image)
    predictions = result['predictions']
    bbox = result['bbox']

    img_with_box = image.copy()
    if bbox is not None:
        draw = ImageDraw.Draw(img_with_box)
        draw.rectangle(bbox, outline='lime', width=4)

    status = "✅ YOLO detected bbox" if not result['used_fallback'] else "ℹ️ Fallback: dùng ảnh gốc (YOLO không detect)"

    return img_with_box, predictions, status

demo = gr.Interface(
    fn=predict_and_visualize,
    inputs=gr.Image(type='pil', label='Upload ảnh món ăn'),
    outputs=[
        gr.Image(label='Bounding box (nếu có)'),
        gr.Label(label='Top-5 predictions', num_top_classes=5),
        gr.Textbox(label='Trạng thái')
    ],
    title='🍜 Food Recognition — 25 món ăn',
    description=(
        "Model: EfficientNet-B0 fine-tuned + YOLOv8n detection.\n"
        "Test accuracy: 83.3% | F1-macro: 83.3% | Inference: ~40ms (GPU)\n"
        "25 classes: pizza, hamburger, sushi, ramen, tacos, pho, fried_rice, spring_rolls, "
        "dumplings, gyoza, ice_cream, donuts, cheesecake, chocolate_cake, waffles, caesar_salad, "
        "caprese_salad, sashimi, steak, omelette, pancakes, spaghetti_bolognese, club_sandwich, paella, takoyaki"
    ),
    examples=[str(p) for p in EXAMPLES_DIR.glob('*.jpg')][:7] if EXAMPLES_DIR.exists() else None,
)

if __name__ == '__main__':
    demo.launch()