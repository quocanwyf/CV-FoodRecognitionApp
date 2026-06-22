import random
from pathlib import Path
from PIL import Image

DATA_DIR = Path(r"C:\Programming\FoodRecognitionApp")  # sua lai duong dan thuc te chua anh food25 cua ban
OUTPUT_DIR = Path(__file__).parent / "test_images" / "multi_food"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

def find_food25_dir():
    candidates = [
        DATA_DIR / "models" / "food25",
        DATA_DIR / "data" / "food25",
        Path(r"C:\Programming\FoodRecognitionApp\examples"),
    ]
    for c in candidates:
        if c.exists():
            return c
    raise FileNotFoundError("Khong tim thay folder anh food25. Sua DATA_DIR trong script nay.")

def compose_combo(class_names, image_pool, size=(800, 400)):
    canvas = Image.new("RGB", size, "white")
    n = len(class_names)
    slot_w = size[0] // n
    ground_truth = []
    for i, cls in enumerate(class_names):
        img_path = random.choice(image_pool[cls])
        img = Image.open(img_path).convert("RGB")
        img = img.resize((slot_w - 10, size[1] - 10))
        x_offset = i * slot_w + 5
        canvas.paste(img, (x_offset, 5))
        ground_truth.append({"class": cls, "approx_bbox": (x_offset, 5, x_offset + slot_w - 10, size[1] - 5)})
    return canvas, ground_truth

if __name__ == "__main__":
    food_dir = find_food25_dir()
    classes = [d.name for d in food_dir.iterdir() if d.is_dir()]
    print(f"Tim thay {len(classes)} classes tai {food_dir}")

    image_pool = {cls: list((food_dir / cls).glob("*.jpg")) for cls in classes}

    combos = [
        random.sample(classes, 2) for _ in range(5)
    ] + [
        random.sample(classes, 3) for _ in range(5)
    ]

    log = []
    for i, combo in enumerate(combos):
        canvas, gt = compose_combo(combo, image_pool)
        out_path = OUTPUT_DIR / f"combo_{i+1}_{'_'.join(combo)}.jpg"
        canvas.save(out_path)
        log.append({"file": out_path.name, "classes": combo})
        print(f"Da tao: {out_path.name} -> {combo}")

    print(f"\nDa tao {len(combos)} anh test multi-food tai {OUTPUT_DIR}")