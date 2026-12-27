import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import MainLayout from "./layout/MainLayout";
import UserManagement from "./pages/admin/UserManagement";
import RegisterUser from "./pages/admin/RegisterUser";
import Profile from "./pages/Profile";
import Shipments from "./pages/Shipments";
import CreateShipment from "./pages/CreateShipment";
import ExtractDocument from "./pages/ExtractDocument";

function App() {
  return (
    <Routes>
      {/* 独立登录页（无 Header / Footer） */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />

      {/* 登录后共用 Header + Footer 的页面（MainLayout/Header 会自动从 localStorage 读取登录用户） */}
      <Route element={<MainLayout />}>
        <Route path="/admin/users" element={<UserManagement />} />
        <Route path="/admin/users/register" element={<RegisterUser />} />
        <Route path="/shipments" element={<Shipments />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/shipments/create" element={<CreateShipment />} />
        <Route path="/documents/extract" element={<ExtractDocument />} />
      </Route>

      <Route path="*" element={<div className="p-6">404 Page Not Found</div>} />
    </Routes>
  );
}

export default App;