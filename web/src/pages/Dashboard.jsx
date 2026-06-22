// web/src/pages/Dashboard.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
// Đã gộp các import lại cho gọn
import { getStats, updateCalorieGoal, getRecommendations } from "../api/meals";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const MACRO_COLORS = {
  protein_g: "#FF6B6B",
  carb_g: "#4ECDC4",
  fat_g: "#A66CFF",
};

const MACRO_LABELS = {
  protein_g: "Protein",
  carb_g: "Carb",
  fat_g: "Fat",
};

// Format "2026-06-22" → "T2 22/6"
function fmtDay(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const dow = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()];
  return `${dow} ${d.getDate()}/${d.getMonth() + 1}`;
}

// Hàm lấy chuỗi YYYY-MM-DD theo đúng giờ Local (Việt Nam)
function getLocalDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function Dashboard() {
  const { token, user, login } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // ĐÃ SỬA: Đưa state recommendation vào đúng bên trong thân Component
  const [recommendation, setRecommendation] = useState(null);

  // Inline edit calorie goal
  const [goalInput, setGoalInput] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalSaved, setGoalSaved] = useState(false);

  useEffect(() => {
    if (!token) return;

    // Gọi song song cả 2 API cho nhanh
    Promise.all([getStats(token), getRecommendations(token)])
      .then(([statsData, recData]) => {
        setStats(statsData);
        setGoalInput(String(statsData.calorie_goal));
        setRecommendation(recData); // Lưu data gợi ý vào state
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSaveGoal() {
    const val = parseFloat(goalInput);
    if (isNaN(val) || val <= 0) return;
    setSavingGoal(true);
    try {
      await updateCalorieGoal(token, val);
      setStats((s) => ({ ...s, calorie_goal: val }));
      setGoalSaved(true);
      setTimeout(() => setGoalSaved(false), 2000);
    } catch (e) {
      alert(e.message);
    } finally {
      setSavingGoal(false);
    }
  }

  if (loading)
    return (
      <p style={{ textAlign: "center", marginTop: 40, color: "#4ECDC4" }}>
        Đang tải dashboard...
      </p>
    );

  if (!stats)
    return (
      <p
        style={{
          textAlign: "center",
          marginTop: 40,
          color: "rgba(255,255,255,0.4)",
        }}
      >
        Không tải được dữ liệu.
      </p>
    );

  const todayStr = getLocalDateString();
  const todayData = stats.daily.find((d) => d.day === todayStr) ?? {
    calories: 0,
    protein_g: 0,
    carb_g: 0,
    fat_g: 0,
  };

  const goal = stats.calorie_goal;
  const progressPct = Math.min((todayData.calories / goal) * 100, 100);
  const remaining = Math.max(goal - todayData.calories, 0);

  // Pie chart data (macro hôm nay theo kcal: protein/carb = ×4, fat = ×9)
  const pieData = [
    {
      name: "Protein",
      value: +(todayData.protein_g * 4).toFixed(1),
      color: "#FF6B6B",
    },
    {
      name: "Carb",
      value: +(todayData.carb_g * 4).toFixed(1),
      color: "#4ECDC4",
    },
    { name: "Fat", value: +(todayData.fat_g * 9).toFixed(1), color: "#A66CFF" },
  ].filter((d) => d.value > 0);

  // Bar chart — fill 7 ngày (kể cả ngày không có data)
  const barData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayStr = getLocalDateString(d);
    const found = stats.daily.find((r) => r.day === dayStr);
    return {
      day: fmtDay(dayStr),
      calories: found?.calories ?? 0,
      isToday: dayStr === todayStr,
    };
  });

  const card = (children, extra = {}) => (
    <div
      style={{
        background: "#1a1d27",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 12,
        padding: "20px 24px",
        ...extra,
      }}
    >
      {children}
    </div>
  );

  return (
    <main className="main-content">
      <h1 className="page-title">Dashboard</h1>
      <p
        style={{
          color: "rgba(255,255,255,0.45)",
          fontSize: 14,
          marginBottom: 28,
        }}
      >
        Xin chào <strong style={{ color: "#818cf8" }}>{user?.username}</strong>{" "}
        — tổng quan dinh dưỡng của bạn
      </p>

      {/* ── Hôm nay: 4 macro cards ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 12,
          marginBottom: 16,
        }}
      >
        {[
          {
            label: "Calo hôm nay",
            value: todayData.calories.toFixed(0),
            unit: "kcal",
            color: "#FFD93D",
          },
          {
            label: "Protein",
            value: todayData.protein_g.toFixed(1),
            unit: "g",
            color: "#FF6B6B",
          },
          {
            label: "Carb",
            value: todayData.carb_g.toFixed(1),
            unit: "g",
            color: "#4ECDC4",
          },
          {
            label: "Fat",
            value: todayData.fat_g.toFixed(1),
            unit: "g",
            color: "#A66CFF",
          },
        ].map(({ label: lbl, value, unit, color }) => (
          <div
            key={lbl}
            style={{
              background: "#1a1d27",
              border: `1px solid ${color}33`,
              borderTop: `3px solid ${color}`,
              borderRadius: 10,
              padding: "16px 14px",
              textAlign: "center",
            }}
          >
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.4)",
                marginBottom: 8,
              }}
            >
              {lbl}
            </p>
            <p style={{ fontSize: 26, fontWeight: 700, color, lineHeight: 1 }}>
              {value}
            </p>
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                marginTop: 4,
              }}
            >
              {unit}
            </p>
          </div>
        ))}
      </div>

      {/* ── Progress bar vs goal ── */}
      {card(
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <span style={{ fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
              Tiến độ calo hôm nay
            </span>
            <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
              {todayData.calories.toFixed(0)} / {goal.toFixed(0)} kcal
            </span>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              borderRadius: 8,
              height: 12,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progressPct}%`,
                background:
                  progressPct >= 100
                    ? "#ef4444"
                    : "linear-gradient(90deg, #6366f1, #4ECDC4)",
                borderRadius: 8,
                transition: "width 0.6s ease",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 8,
            }}
          >
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
              {progressPct >= 100
                ? `⚠️ Vượt ${(todayData.calories - goal).toFixed(0)} kcal`
                : `Còn lại: ${remaining.toFixed(0)} kcal`}
            </span>
            {/* Edit goal */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                Mục tiêu:
              </span>
              <input
                type="number"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value);
                  setGoalSaved(false);
                }}
                style={{
                  width: 72,
                  background: "#0f1117",
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 5,
                  padding: "2px 6px",
                  color: "#fff",
                  fontSize: 12,
                  textAlign: "center",
                  outline: "none",
                }}
              />
              <button
                onClick={handleSaveGoal}
                disabled={savingGoal || goalSaved}
                style={{
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 5,
                  border: "none",
                  background: goalSaved ? "#22c55e22" : "#6366f122",
                  color: goalSaved ? "#22c55e" : "#818cf8",
                  cursor: "pointer",
                }}
              >
                {goalSaved ? "✓" : savingGoal ? "..." : "Lưu"}
              </button>
            </div>
          </div>
        </>,
        { marginBottom: 16 },
      )}

      {/* ── Charts: Bar + Pie ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
          marginBottom: 16,
        }}
      >
        {/* Bar chart — calo 7 ngày */}
        {card(
          <>
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
                marginBottom: 16,
                fontWeight: 600,
              }}
            >
              📊 Calo 7 ngày gần nhất
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData} barSize={28}>
                <XAxis
                  dataKey="day"
                  tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                />
                <Tooltip
                  contentStyle={{
                    background: "#1a1d27",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: "rgba(255,255,255,0.6)" }}
                  formatter={(v) => [`${v.toFixed(0)} kcal`, "Calo"]}
                />
                {/* Đường mục tiêu — render bằng ReferenceLine */}
                <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.isToday ? "#6366f1" : "rgba(99,102,241,0.35)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
                marginTop: 6,
                textAlign: "center",
              }}
            >
              Cột tím đậm = hôm nay
            </p>
          </>,
        )}

        {/* Pie chart — macro hôm nay */}
        {card(
          <>
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
                marginBottom: 8,
                fontWeight: 600,
              }}
            >
              🥧 Tỷ lệ Macro hôm nay (kcal)
            </p>
            {pieData.length === 0 ? (
              <div
                style={{
                  height: 200,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "rgba(255,255,255,0.25)",
                  fontSize: 13,
                }}
              >
                Chưa có dữ liệu hôm nay
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#1a1d27",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v, name) => [`${v} kcal`, name]}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{
                      fontSize: 12,
                      color: "rgba(255,255,255,0.55)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </>,
        )}
      </div>

      {/* ── Weekly summary table ── */}
      {stats.daily.length > 0 &&
        card(
          <>
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
                marginBottom: 14,
                fontWeight: 600,
              }}
            >
              📋 Chi tiết theo ngày
            </p>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{ color: "rgba(255,255,255,0.35)", textAlign: "left" }}
                >
                  {[
                    "Ngày",
                    "Calo",
                    "Protein",
                    "Carb",
                    "Fat",
                    "vs Mục tiêu",
                  ].map((h) => (
                    <th key={h} style={{ padding: "4px 8px", fontWeight: 500 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...stats.daily].reverse().map((row) => {
                  const pct = ((row.calories / goal) * 100).toFixed(0);
                  const over = row.calories > goal;
                  return (
                    <tr
                      key={row.day}
                      style={{
                        borderTop: "1px solid rgba(255,255,255,0.05)",
                        background:
                          row.day === todayStr
                            ? "rgba(99,102,241,0.06)"
                            : "transparent",
                      }}
                    >
                      <td
                        style={{
                          padding: "8px 8px",
                          color: row.day === todayStr ? "#818cf8" : "#fff",
                        }}
                      >
                        {fmtDay(row.day)}
                        {row.day === todayStr ? " (hôm nay)" : ""}
                      </td>
                      <td
                        style={{
                          padding: "8px 8px",
                          color: "#FFD93D",
                          fontWeight: 600,
                        }}
                      >
                        {row.calories.toFixed(0)}
                      </td>
                      <td style={{ padding: "8px 8px", color: "#FF6B6B" }}>
                        {row.protein_g.toFixed(1)}g
                      </td>
                      <td style={{ padding: "8px 8px", color: "#4ECDC4" }}>
                        {row.carb_g.toFixed(1)}g
                      </td>
                      <td style={{ padding: "8px 8px", color: "#A66CFF" }}>
                        {row.fat_g.toFixed(1)}g
                      </td>
                      <td
                        style={{
                          padding: "8px 8px",
                          color: over ? "#ef4444" : "#22c55e",
                          fontWeight: 600,
                        }}
                      >
                        {over
                          ? `+${(row.calories - goal).toFixed(0)}`
                          : `-${(goal - row.calories).toFixed(0)}`}{" "}
                        kcal
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>,
        )}

      {/* ── AI Recommendation (P16) ── */}
      {recommendation && (
        <div
          style={{
            background: "linear-gradient(135deg, #1a1d27 0%, #1e1e32 100%)",
            border: "1px solid #6366f144",
            borderRadius: 12,
            padding: "20px 24px",
            marginTop: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 24 }}>💡</span>
            <h3 style={{ fontSize: 16, color: "#818cf8", margin: 0 }}>
              Gợi ý cho hôm nay
            </h3>
          </div>
          <p
            style={{
              fontSize: 14,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 16,
            }}
          >
            {recommendation.message}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 12,
            }}
          >
            {recommendation.suggestions.map((food, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(0,0,0,0.2)",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: 8,
                  padding: "12px",
                }}
              >
                <div
                  style={{ fontWeight: 600, color: "#fff", marginBottom: 6 }}
                >
                  {food.label}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.4)",
                    marginBottom: 2,
                  }}
                >
                  🔥 {food.calories_per_100g} kcal / 100g
                </div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                  🥩 {food.protein_g}g đạm
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
