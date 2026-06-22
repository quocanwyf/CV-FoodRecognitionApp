// web/src/App.jsx  (P13 — thêm routing + auth)
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Trang chính (code cũ của bạn — giữ nguyên)
import UploadZone from "./components/UploadZone";
import NutritionCard from "./components/NutritionCard";
import ResultOverlay from "./components/ResultOverlay";
import { useState } from "react";
import "./App.css";
import History from "./pages/History";
import AddFoodManual from "./components/AddFoodManual";
import { getFoods } from "./api/meals";
import { useEffect } from "react";
import Dashboard from "./pages/Dashboard";

// ── Navbar ────────────────────────────────────────────────────────────────────
function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        🍜 FoodApp
      </Link>
      <div className="nav-right">
        {user ? (
          <>
            <span className="nav-user">👤 {user.username}</span>
            <Link
              to="/history"
              style={{
                fontSize: "0.875rem",
                color: "rgba(255,255,255,0.7)",
                textDecoration: "none",
              }}
            >
              📋 Lịch sử
            </Link>
            <Link
              to="/dashboard"
              style={{
                fontSize: "0.875rem",
                color: "rgba(255,255,255,0.7)",
                textDecoration: "none",
              }}
            >
              📊 Dashboard
            </Link>
            <button className="nav-logout" onClick={logout}>
              Đăng xuất
            </button>
          </>
        ) : (
          <Link to="/login" className="nav-login-btn">
            Đăng nhập
          </Link>
        )}
      </div>
    </nav>
  );
}

// ── Trang chính (giữ nguyên logic cũ) ────────────────────────────────────────
function HomePage() {
  const [result, setResult] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null); // Đổi thành lưu File gốc thay vì URL
  const [loading, setLoading] = useState(false);
  const [nutritionDB, setNutritionDB] = useState({});

  // Nhớ lấy thêm token từ useAuth để truyền vào Header chống lỗi 401
  const { user, token } = useAuth();

  useEffect(() => {
    getFoods()
      .then((foods) => {
        const map = {};
        foods.forEach((f) => {
          map[f.key] = f;
        });
        setNutritionDB(map);
      })
      .catch(console.error);
  }, []);

  const handleImageSelect = async (file) => {
    setSelectedFile(file);
    setResult(null);
    setLoading(true);

    // Chuẩn bị form data để bắn lên FastAPI
    const formData = new FormData();
    formData.append("file", file); // Tên field là "file" khớp với tham số UploadFile bên Python

    try {
      const res = await fetch("http://localhost:8000/predict", {
        method: "POST",
        // Đính kèm token nếu có (đề phòng API yêu cầu đăng nhập)
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!res.ok) {
        if (res.status === 401)
          throw new Error("Lỗi xác thực: Vui lòng đăng nhập lại");
        throw new Error("Lỗi khi nhận diện ảnh từ Server");
      }

      const data = await res.json();
      setResult(data);
    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-content">
      <h1 className="page-title">Nhận diện món ăn</h1>
      {user && (
        <p className="welcome-hint">
          Xin chào, <strong>{user.username}</strong>! Upload ảnh để bắt đầu.
        </p>
      )}

      {/* 1. Sửa lại tên prop thành onImageSelect cho khớp với UploadZone */}
      <UploadZone onImageSelect={handleImageSelect} />

      {/* Hiển thị trạng thái loading cho UX xịn xò */}
      {loading && (
        <p style={{ textAlign: "center", marginTop: 20, color: "#4ECDC4" }}>
          Đang phân tích món ăn... ⏳
        </p>
      )}

      {result && selectedFile && (
        <>
          {/* 2. Sửa lại tên prop cho khớp với ResultOverlay.jsx */}
          <ResultOverlay
            imageFile={selectedFile}
            detections={result.detections}
          />

          <div className="nutrition-list">
            {result.detections.map((det, i) => (
              <NutritionCard
                key={i}
                index={i} // 3. Truyền thêm index để NutritionCard đổi màu sinh động
                detection={det}
                nutritionDB={nutritionDB}
              />
            ))}
          </div>
          <AddFoodManual />
        </>
      )}
    </main>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
function AppInner() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Route bảo vệ — cần login */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <History />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </BrowserRouter>
  );
}
