import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import MainLayout from "./layout/MainLayout";
import UserManagement from "./pages/admin/UserManagement";

function App() {
  // 后续接上真实登录后，从 Context 或 localStorage 读取
  const currentUser = {
    name: "Cai Yi",
    role: "System Administrator",
  };

  return (
    <Routes>
      {/* 独立登录页（无 Header / Footer） */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />

      {/* 登录后共用 Header + Footer 的页面 */}
      <Route element={<MainLayout user={currentUser} />}>
        <Route path="/admin/users" element={<UserManagement />} />
        {/* 后续 CDE 和 CCM 的路由直接加在这里 */}
      </Route>

      <Route path="*" element={<div className="p-6">404 Page Not Found</div>} />
    </Routes>
  );
}

export default App;