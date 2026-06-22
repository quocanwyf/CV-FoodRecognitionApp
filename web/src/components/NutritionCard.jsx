// web/src/components/NutritionCard.jsx
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { logMeal } from "../api/meals";

const COLORS = ["#FF6B6B", "#4ECDC4", "#FFD93D", "#A66CFF", "#6BCB77"];

// Scale dinh dưỡng từ per-100g theo gram mới
function scaleNutrition(dbEntry, grams) {
  const ratio = grams / 100;
  return {
    calories: +(dbEntry.calories_per_100g * ratio).toFixed(1),
    protein_g: +(dbEntry.protein_g * ratio).toFixed(1),
    carb_g: +(dbEntry.carb_g * ratio).toFixed(1),
    fat_g: +(dbEntry.fat_g * ratio).toFixed(1),
  };
}

export default function NutritionCard({ detection, index, nutritionDB }) {
  const color = COLORS[index % COLORS.length];
  const { token } = useAuth();

  // nutritionDB entry cho món này (nếu có)
  const dbEntry = nutritionDB?.[detection.label];

  // State chỉnh sửa
  const [grams, setGrams] = useState(
    detection.nutrition.estimated_grams ?? dbEntry?.typical_serving_g ?? 100,
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Tính dinh dưỡng hiện tại dựa trên gram
  const nutrition = dbEntry
    ? scaleNutrition(dbEntry, grams)
    : {
        calories: detection.nutrition.calories,
        protein_g: detection.nutrition.protein_g,
        carb_g: detection.nutrition.carb_g,
        fat_g: detection.nutrition.fat_g,
      };

  // Reset saved khi gram thay đổi
  useEffect(() => {
    setSaved(false);
  }, [grams]);

  function handleGramChange(e) {
    const v = parseFloat(e.target.value);
    if (!isNaN(v) && v > 0) setGrams(v);
  }

  async function handleLog() {
    if (!token) return alert("Vui lòng đăng nhập để lưu bữa ăn");
    setSaving(true);
    try {
      await logMeal(token, {
        label: detection.label,
        estimated_grams: grams,
        calories: nutrition.calories,
        protein_g: nutrition.protein_g,
        carb_g: nutrition.carb_g,
        fat_g: nutrition.fat_g,
      });
      setSaved(true);
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      style={{
        background: "#1a1d27",
        border: `1px solid ${color}44`,
        borderLeft: `4px solid ${color}`,
        borderRadius: 10,
        padding: "16px 20px",
        marginBottom: 12,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 18, color }}>
          {detection.label.replace(/_/g, " ")}
        </span>
        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.35)" }}>
          {(detection.confidence * 100).toFixed(1)}% tin cậy
        </span>
      </div>

      {/* Gram input */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <label style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
          Khối lượng:
        </label>
        <input
          type="number"
          value={grams}
          onChange={handleGramChange}
          min={1}
          style={{
            width: 80,
            background: "#0f1117",
            border: `1px solid ${color}66`,
            borderRadius: 6,
            padding: "4px 8px",
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            outline: "none",
            textAlign: "center",
          }}
        />
        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>g</span>
        {dbEntry && (
          <button
            onClick={() => setGrams(dbEntry.typical_serving_g)}
            style={{
              fontSize: 11,
              padding: "3px 8px",
              background: "transparent",
              border: `1px solid ${color}44`,
              color: color,
              borderRadius: 5,
              cursor: "pointer",
              opacity: 0.7,
            }}
          >
            Mặc định ({dbEntry.typical_serving_g}g)
          </button>
        )}
        {!dbEntry && (
          <span
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.25)",
              fontStyle: "italic",
            }}
          >
            (dữ liệu predict — không scale được)
          </span>
        )}
      </div>

      {/* Nutrition grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 8,
          marginBottom: 14,
        }}
      >
        {[
          { label: "Calo", value: nutrition.calories.toFixed(0), unit: "kcal" },
          {
            label: "Protein",
            value: nutrition.protein_g.toFixed(1),
            unit: "g",
          },
          { label: "Carb", value: nutrition.carb_g.toFixed(1), unit: "g" },
          { label: "Fat", value: nutrition.fat_g.toFixed(1), unit: "g" },
        ].map(({ label, value, unit }) => (
          <div
            key={label}
            style={{
              background: "#0f1117",
              borderRadius: 8,
              padding: "10px 8px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.4)",
                marginBottom: 4,
              }}
            >
              {label}
            </div>
            <div style={{ fontWeight: 700, fontSize: 18, color }}>{value}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
              {unit}
            </div>
          </div>
        ))}
      </div>

      {/* Nút lưu */}
      <button
        onClick={handleLog}
        disabled={saving || saved}
        style={{
          width: "100%",
          padding: "8px 0",
          borderRadius: 7,
          border: "none",
          background: saved ? "#22c55e22" : `${color}22`,
          color: saved ? "#22c55e" : color,
          fontWeight: 600,
          fontSize: 14,
          cursor: saved ? "default" : "pointer",
          transition: "all 0.2s",
          letterSpacing: 0.3,
        }}
      >
        {saved
          ? "✓ Đã lưu vào nhật ký"
          : saving
            ? "Đang lưu..."
            : `Lưu bữa ăn (${grams}g)`}
      </button>

      {detection.fallback && (
        <p
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.25)",
            marginTop: 8,
            fontStyle: "italic",
          }}
        >
          * Fallback — dinh dưỡng ước tính, không scale theo gram
        </p>
      )}
    </div>
  );
}
