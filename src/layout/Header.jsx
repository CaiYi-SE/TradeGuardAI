
import React from "react";
import { Bell, UserCircle, LogOut } from "lucide-react";

const Header = ({ user, navItems }) => {
  return (
    <header className="bg-[#132920] text-white shadow-md">
      <div className="flex items-center justify-between px-8 py-4">

        {/* Logo and Navigation */}
        <div className="flex items-center gap-10">
          <h1 className="text-2xl font-bold tracking-wide">
            TradeGuard <span className="text-green-400">AI</span>
          </h1>

          <nav className="flex items-center gap-6">
            {navItems.map((item) => (
              <a
                key={item.name}
                href={item.path}
                className="text-sm text-gray-200 hover:text-green-400 transition"
              >
                {item.name}
              </a>
            ))}
          </nav>
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-5">
          <button className="hover:text-green-400">
            <Bell size={20} />
          </button>

          <div className="flex items-center gap-2">
            <UserCircle size={25} />

            <div>
              <p className="text-sm font-medium">
                {user.name}
              </p>
              <p className="text-xs text-gray-300">
                {user.role}
              </p>
            </div>
          </div>

          <button className="flex items-center gap-2 text-sm hover:text-green-400">
            <LogOut size={18} />
            Logout
          </button>
        </div>

      </div>
    </header>
  );
};

export default Header;
