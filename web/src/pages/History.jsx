// web/src/pages/History.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getMeals, deleteMeal } from "../api/meals";

const MEAL_TYPE_LABEL = {
  breakfast: "🌅 Sáng",
  lunch: "☀️ Trưa",
  dinner: "🌙 Tối",
  snack: "🍿 Snack",
};

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function History() {
  const { token } = useAuth();
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMeals(token)
      .then(setMeals)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleDelete(id) {
    if (!confirm("Xóa bữa ăn này?")) return;
    await deleteMeal(token, id);
    setMeals((prev) => prev.filter((m) => m.id !== id));
  }

  // Tổng hôm nay
  const today = new Date().toDateString();
  const todayMeals = meals.filter(
    (m) => new Date(m.logged_at).toDateString() === today,
  );
  const todayCalories = todayMeals.reduce((s, m) => s + m.calories, 0);

  if (loading)
    return (
      <p style={{ textAlign: "center", marginTop: 40, color: "#4ECDC4" }}>
        Đang tải...
      </p>
    );

  return (
    <main className="main-content">
      <h1 className="page-title">Lịch sử bữa ăn</h1>

      {/* Tổng hôm nay */}
      <div
        style={{
          background: "#1a1d27",
          border: "1px solid #6366f133",
          borderRadius: 10,
          padding: "14px 20px",
          marginBottom: 24,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 14 }}>
          Hôm nay ({todayMeals.length} bữa)
        </span>
        <span style={{ fontWeight: 700, fontSize: 22, color: "#FFD93D" }}>
          {todayCalories.toFixed(0)}{" "}
          <span style={{ fontSize: 14, fontWeight: 400 }}>kcal</span>
        </span>
      </div>

      {meals.length === 0 ? (
        <p
          style={{
            color: "rgba(255,255,255,0.4)",
            textAlign: "center",
            marginTop: 60,
          }}
        >
          Chưa có bữa ăn nào được lưu.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {meals.map((meal) => (
            <div
              key={meal.id}
              style={{
                background: "#1a1d27",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 16,
                    color: "#fff",
                    marginBottom: 4,
                  }}
                >
                  {meal.label.replace(/_/g, " ")}
                </div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
                  {MEAL_TYPE_LABEL[meal.meal_type] || meal.meal_type} ·{" "}
                  {formatDate(meal.logged_at)}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{ fontWeight: 700, color: "#FFD93D", fontSize: 18 }}
                  >
                    {meal.calories.toFixed(0)} kcal
                  </div>
                  <div
                    style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}
                  >
                    P:{meal.protein_g.toFixed(1)}g · C:{meal.carb_g.toFixed(1)}g
                    · F:{meal.fat_g.toFixed(1)}g
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(meal.id)}
                  style={{
                    background: "rgba(239,68,68,0.12)",
                    border: "1px solid rgba(239,68,68,0.3)",
                    color: "#fca5a5",
                    borderRadius: 6,
                    padding: "4px 10px",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
