import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { User, LogOut } from "lucide-react";
import logo from "../assets/tradeguardai-logo.png";
import { NAV_ITEMS_BY_ROLE } from "../config/navConfig";

function Header({ user }) {
  const navigate = useNavigate();

  // Use the passed prop, or fall back to the logged-in user saved in localStorage
  const storedUser = localStorage.getItem("user");
  const currentUser = user || (storedUser ? JSON.parse(storedUser) : null);

  const navItems = NAV_ITEMS_BY_ROLE[currentUser?.role] || [];

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <header className="w-full h-16 bg-white border-b border-gray-200 px-6 lg:px-10 flex items-center justify-between sticky top-0 z-30">
      {/* 左侧：Logo + 动态导航栏 */}
      <div className="flex items-center gap-6">
        <img
          src={logo}
          alt="TradeGuard AI"
          className="h-9 object-contain"
        />

        <nav className="flex items-center gap-2">
          {navItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? "bg-[#E3EFE8] text-[#1D3B2D]"
                    : "text-gray-600 hover:bg-gray-100"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* 右侧：当前用户信息 + 退出登录 */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="flex items-center gap-3 px-2 py-1 rounded-lg hover:bg-gray-100 transition cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded-full bg-[#E3EFE8] flex items-center justify-center text-[#1D3B2D]">
              <User className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-gray-900">
                {currentUser?.fullName || currentUser?.name || "User"}
              </p>
              <p className="text-xs text-gray-500">
                {currentUser?.role || ""}
              </p>
            </div>
          </button>
        </div>

      <div className="h-6 w-px bg-gray-200 mx-1" />
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </header>
  );
}

export default Header;