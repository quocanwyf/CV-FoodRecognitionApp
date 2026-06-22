import time
import json
from pathlib import Path
from PIL import Image

from pipeline_2 import FoodRecognitionPipeline
from utils.draw_boxes import draw_multi_boxes

TEST_DIR = Path(__file__).parent / "test_images" / "multi_food"
RESULTS_DIR = TEST_DIR / "results"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

pipeline = FoodRecognitionPipeline()

def parse_expected_count(filename):
    # ten file dang combo_N_class1_class2[_class3].jpg
    stem = filename.stem
    parts = stem.split("_")
    # bo "combo" va so thu tu, con lai la ten class noi voi "_"
    # vi class name cung co "_" (vd club_sandwich) nen dem so file goc
    return None  # se dung log.json tu compose_test_images thay vi parse filename

log = []
combo_files = sorted(TEST_DIR.glob("combo_*.jpg"))

print(f"Tim thay {len(combo_files)} anh test multi-food\n")

for img_path in combo_files:
    img = Image.open(img_path).convert("RGB")

    start = time.time()
    detections = pipeline.predict(img)
    elapsed = (time.time() - start) * 1000

    n_boxes = sum(1 for d in detections if d["bbox"] is not None)
    is_fallback = detections[0]["fallback"] if detections else True

    annotated = draw_multi_boxes(img, detections)
    out_path = RESULTS_DIR / f"annotated_{img_path.name}"
    annotated.save(out_path)

    top1_labels = [list(d["predictions"].keys())[0] for d in detections]

    entry = {
        "file": img_path.name,
        "n_boxes_detected": n_boxes,
        "fallback": is_fallback,
        "top1_labels": top1_labels,
        "inference_ms": round(elapsed, 1)
    }
    log.append(entry)

    status = "FALLBACK (khong detect duoc vung rieng)" if is_fallback else f"{n_boxes} box"
    print(f"{img_path.name:45s} | {status:35s} | {elapsed:6.1f}ms | top1: {top1_labels}")

# ----- Test edge case: anh 1 mon (regression test, dung anh co san trong examples/) -----
print("\n--- Regression test: anh 1 mon ---")
examples_dir = Path(__file__).parent / "examples"
single_food_dirs = [d for d in examples_dir.iterdir() if d.is_dir()]
if single_food_dirs:
    sample_dir = single_food_dirs[0]
    sample_img_path = next(sample_dir.glob("*.jpg"), None)
    if sample_img_path:
        img = Image.open(sample_img_path).convert("RGB")
        start = time.time()
        detections = pipeline.predict(img)
        elapsed = (time.time() - start) * 1000
        n_boxes = sum(1 for d in detections if d["bbox"] is not None)
        top1 = list(detections[0]["predictions"].keys())[0]
        print(f"{sample_img_path.name} (class thuc: {sample_dir.name}) | {n_boxes} box | top1: {top1} | {elapsed:.1f}ms")
        log.append({
            "file": sample_img_path.name,
            "test_type": "single_food_regression",
            "true_class": sample_dir.name,
            "n_boxes_detected": n_boxes,
            "top1_label": top1,
            "inference_ms": round(elapsed, 1)
        })

# ----- Test edge case: anh khong co mon nao (anh trang) -----
print("\n--- Edge case: anh khong co mon nao ---")
blank_img = Image.new("RGB", (224, 224), color="white")
start = time.time()
detections = pipeline.predict(blank_img)
elapsed = (time.time() - start) * 1000
print(f"Anh trang | fallback={detections[0]['fallback']} | {elapsed:.1f}ms")
log.append({"test_type": "blank_image_edge_case", "fallback": detections[0]["fallback"], "inference_ms": round(elapsed, 1)})

with open(RESULTS_DIR / "test_log.json", "w", encoding="utf-8") as f:
    json.dump(log, f, indent=2, ensure_ascii=False)

print(f"\nDa luu ket qua chi tiet + anh annotated tai: {RESULTS_DIR}")