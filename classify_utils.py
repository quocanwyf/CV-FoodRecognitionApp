import torch
import timm
import json
from pathlib import Path
from torchvision import transforms

BASE_DIR = Path(__file__).parent
DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

with open(BASE_DIR / 'models' / 'class_to_idx.json') as f:
    class_to_idx = json.load(f)
idx_to_class = {v: k for k, v in class_to_idx.items()}
NUM_CLASSES = len(class_to_idx)

_classifier = None

def load_classifier():
    global _classifier
    if _classifier is None:
        model = timm.create_model('efficientnet_b0', pretrained=False, num_classes=NUM_CLASSES)
        model.load_state_dict(torch.load(BASE_DIR / 'models' / 'efficientnet_finetuned_best.pth', map_location=DEVICE))
        _classifier = model.to(DEVICE).eval()
    return _classifier

val_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

def classify_image(pil_image, top_k=5):
    model = load_classifier()
    tensor = val_transform(pil_image).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        output = model(tensor)
        probs = torch.softmax(output, dim=1)[0]
    top_probs, top_idxs = torch.topk(probs, top_k)
    return {idx_to_class[idx.item()]: float(prob) for prob, idx in zip(top_probs, top_idxs)}