import { useEffect, useRef } from "react";

const COLORS = ["#FF6B6B", "#4ECDC4", "#FFD93D", "#A66CFF", "#6BCB77"];

export default function ResultOverlay({ imageFile, detections }) {
  const canvasRef = useRef();
  const imgRef = useRef();

  useEffect(() => {
    if (!imageFile || !detections.length) return;

    const img = imgRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      detections.forEach((det, i) => {
        if (!det.bbox) return;
        const [x1, y1, x2, y2] = det.bbox;
        const color = COLORS[i % COLORS.length];

        // vẽ box
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        // vẽ label background
        const label = `${det.label} ${(det.confidence * 100).toFixed(0)}%`;
        ctx.font = "bold 18px Segoe UI";
        const textW = ctx.measureText(label).width;
        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - 28, textW + 12, 28);

        // vẽ label text
        ctx.fillStyle = "#000";
        ctx.fillText(label, x1 + 6, y1 - 8);
      });
    };

    img.src = URL.createObjectURL(imageFile);
  }, [imageFile, detections]);

  return (
    <div style={{ position: "relative" }}>
      {/* img ẩn để load ảnh gốc */}
      <img ref={imgRef} style={{ display: "none" }} alt="" />
      <canvas
        ref={canvasRef}
        style={{ width: "100%", borderRadius: 12, display: "block" }}
      />
    </div>
  );
}
