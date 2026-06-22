// web/src/components/AddFoodManual.jsx
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getFoods, logMeal } from "../api/meals";

function scaleNutrition(item, grams) {
  const ratio = grams / 100;
  return {
    calories: +(item.calories_per_100g * ratio).toFixed(1),
    protein_g: +(item.protein_g * ratio).toFixed(1),
    carb_g: +(item.carb_g * ratio).toFixed(1),
    fat_g: +(item.fat_g * ratio).toFixed(1),
  };
}

export default function AddFoodManual() {
  const { token } = useAuth();
  const [foods, setFoods] = useState([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [grams, setGrams] = useState(100);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getFoods().then(setFoods).catch(console.error);
  }, []);

  const selected = foods.find((f) => f.key === selectedKey);
  const nutrition = selected ? scaleNutrition(selected, grams) : null;

  // Reset khi đổi món hoặc gram
  useEffect(() => {
    setSaved(false);
  }, [selectedKey, grams]);

  // Khi chọn món → set gram mặc định
  function handleSelectFood(key) {
    setSelectedKey(key);
    const food = foods.find((f) => f.key === key);
    if (food) setGrams(food.typical_serving_g);
  }

  async function handleLog() {
    if (!selected || !token) return;
    setSaving(true);
    try {
      await logMeal(token, {
        label: selected.key,
        estimated_grams: grams,
        ...nutrition,
      });
      setSaved(true);
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ marginTop: 24 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "transparent",
          border: "1px dashed rgba(255,255,255,0.2)",
          borderRadius: 8,
          color: "rgba(255,255,255,0.5)",
          padding: "10px 16px",
          fontSize: 14,
          cursor: "pointer",
          width: "100%",
          justifyContent: "center",
          transition: "all 0.2s",
        }}
      >
        {open ? "✕ Đóng" : "+ Thêm món thủ công"}
      </button>

      {open && (
        <div
          style={{
            marginTop: 12,
            background: "#1a1d27",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 10,
            padding: "16px 20px",
          }}
        >
          <p
            style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.4)",
              marginBottom: 14,
            }}
          >
            Chọn món từ danh sách và nhập khối lượng
          </p>

          {/* Dropdown */}
          <div style={{ marginBottom: 14 }}>
            <label
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.5)",
                display: "block",
                marginBottom: 6,
              }}
            >
              Chọn món
            </label>
            <select
              value={selectedKey}
              onChange={(e) => handleSelectFood(e.target.value)}
              style={{
                width: "100%",
                background: "#0f1117",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 7,
                padding: "8px 12px",
                color: selectedKey ? "#fff" : "rgba(255,255,255,0.35)",
                fontSize: 14,
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="" disabled>
                -- Chọn món ăn --
              </option>
              {foods.map((f) => (
                <option
                  key={f.key}
                  value={f.key}
                  style={{ background: "#1a1d27" }}
                >
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Gram input */}
          {selected && (
            <>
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
                  min={1}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!isNaN(v) && v > 0) setGrams(v);
                  }}
                  style={{
                    width: 80,
                    background: "#0f1117",
                    border: "1px solid #6366f166",
                    borderRadius: 6,
                    padding: "4px 8px",
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 600,
                    outline: "none",
                    textAlign: "center",
                  }}
                />
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
                  g
                </span>
                <button
                  onClick={() => setGrams(selected.typical_serving_g)}
                  style={{
                    fontSize: 11,
                    padding: "3px 8px",
                    background: "transparent",
                    border: "1px solid #6366f144",
                    color: "#818cf8",
                    borderRadius: 5,
                    cursor: "pointer",
                  }}
                >
                  Mặc định ({selected.typical_serving_g}g)
                </button>
              </div>

              {/* Preview dinh dưỡng */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                {[
                  {
                    label: "Calo",
                    value: nutrition.calories.toFixed(0),
                    unit: "kcal",
                    color: "#FFD93D",
                  },
                  {
                    label: "Protein",
                    value: nutrition.protein_g.toFixed(1),
                    unit: "g",
                    color: "#FF6B6B",
                  },
                  {
                    label: "Carb",
                    value: nutrition.carb_g.toFixed(1),
                    unit: "g",
                    color: "#4ECDC4",
                  },
                  {
                    label: "Fat",
                    value: nutrition.fat_g.toFixed(1),
                    unit: "g",
                    color: "#A66CFF",
                  },
                ].map(({ label, value, unit, color }) => (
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
                    <div style={{ fontWeight: 700, fontSize: 18, color }}>
                      {value}
                    </div>
                    <div
                      style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}
                    >
                      {unit}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleLog}
                disabled={saving || saved}
                style={{
                  width: "100%",
                  padding: "8px 0",
                  borderRadius: 7,
                  border: "none",
                  background: saved ? "#22c55e22" : "#6366f122",
                  color: saved ? "#22c55e" : "#818cf8",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: saved ? "default" : "pointer",
                }}
              >
                {saved
                  ? "✓ Đã lưu"
                  : saving
                    ? "Đang lưu..."
                    : `Lưu ${selected.label} (${grams}g)`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
