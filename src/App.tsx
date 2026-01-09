import { Routes, Route, Navigate, Outlet } from "react-router";
import Navigation from "./components/Navigation";

// Auth Pages
import SignUpPage from "./pages/auth/sign-up";
import SignInPage from "./pages/auth/sign-in";

// Admin Pages
import DashboardPage from "./pages/dashboard/Dashboard";
import CustomerPage from "./pages/dashboard/Customer/Customer";
import ProductListPage from "./pages/dashboard/Product/ProductList";
import ProductDetailPage from "./pages/dashboard/Product/ProductDetail";
import UserPage from "./pages/dashboard/User";

// Client Pages (User)
import HomePage from "./pages/client/home/HomePage";
import ClientLayout from "./components/layout/ClientLayout";

import "./App.css";

// 1. Tạo Layout cho Admin để tránh lặp code
const AdminLayout = () => {
  return (
    <div className="flex h-screen overflow-hidden">
      <Navigation />
      <main className="flex-1 overflow-y-auto bg-gray-50">
        <Outlet /> {/* Nơi các route con của Admin sẽ hiển thị */}
      </main>
    </div>
  );
};

function App() {
  return (
    <Routes>
      {/* --- AUTHENTICATION ROUTES --- */}
      <Route path="/sign-up" element={<SignUpPage />} />
      <Route path="/sign-in" element={<SignInPage />} />

      {/* --- CLIENT / USER ROUTES (Mới thêm) --- */}
      {/* Sử dụng ClientLayout chứa Header và Footer của người dùng */}
      <Route element={<ClientLayout />}>
        <Route path="/" element={<HomePage />} />
        {/* Sau này có thể thêm: /shop, /cart, /checkout tại đây */}
      </Route>

      {/* --- ADMIN ROUTES --- */}
      {/* Gom nhóm tất cả các trang Admin vào trong AdminLayout */}
      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/customer" element={<CustomerPage />} />
        
        {/* Product Group */}
        <Route path="/product" element={<ProductListPage />} />
        <Route path="/product/productlist" element={<ProductListPage />} />
        <Route path="/product/detail/:id" element={<ProductDetailPage />} />
        
        {/* System & Users */}
        <Route path="/user" element={<UserPage />} />
      </Route>

      {/* Fallback: Nếu nhập sai link không tồn tại thì về trang chủ */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;