// web/src/api/meals.js
const BASE = "http://localhost:8000";

export async function logMeal(token, mealData) {
  const res = await fetch(`${BASE}/meals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(mealData),
  });
  if (!res.ok) throw new Error("Không thể lưu bữa ăn");
  return res.json();
}

export async function getMeals(token) {
  const res = await fetch(`${BASE}/meals`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Không thể tải lịch sử");
  return res.json();
}

export async function deleteMeal(token, mealId) {
  const res = await fetch(`${BASE}/meals/${mealId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Không thể xóa bữa ăn");
}

export async function getFoods() {
  const res = await fetch(`${BASE}/meals/foods`);
  if (!res.ok) throw new Error("Không tải được danh sách món");
  return res.json();
}

// ── P15 ──────────────────────────────────────────────────────────────────────
export async function getStats(token) {
  const res = await fetch(`${BASE}/meals/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Không tải được thống kê");
  return res.json();
}

export async function updateCalorieGoal(token, calorie_goal) {
  const res = await fetch(`${BASE}/auth/me/goal`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ calorie_goal }),
  });
  if (!res.ok) throw new Error("Không cập nhật được mục tiêu");
  return res.json();
}

export async function getRecommendations(token) {
  const res = await fetch(`${BASE}/meals/recommendations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Không tải được gợi ý");
  return res.json();
}
