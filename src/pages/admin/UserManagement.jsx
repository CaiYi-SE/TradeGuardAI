import React, { useState } from "react";
import { Plus } from "lucide-react";

const INITIAL_USERS = [
  { id: "U002", fullName: "Nur Aisyah Rahmar", email: "aisyah@gmail.com", role: "System Administrator", status: "Active" },
  { id: "U003", fullName: "Amira Tan", email: "aisyah@gmail.com", role: "CDE", status: "Active" },
  { id: "U004", fullName: "Daniel Lee Wei Jian", email: "aisyah@gmail.com", role: "CCM", status: "Active" },
  { id: "U005", fullName: "Jason Lim", email: "aisyah@gmail.com", role: "CCM", status: "Active" },
  { id: "U006", fullName: "Farah Ismail", email: "aisyah@gmail.com", role: "CDE", status: "Inactive" },
  { id: "U007", fullName: "Mei Wong", email: "aisyah@gmail.com", role: "CDE", status: "Inactive" },
];

function UserManagement() {
  const [users, setUsers] = useState(INITIAL_USERS);

  const toggleUserStatus = (userId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: u.status === "Active" ? "Inactive" : "Active" }
          : u
      )
    );
  };

  return (
    <div className="w-full">
      {/* 页面标题与按钮 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#2F6A4F] uppercase flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6A4F]" />
            Account Administration
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            User Management
          </h1>
          <p className="text-sm text-gray-500 mt-1.5">
            Manage user accounts and access permissions
          </p>
        </div>

        <button
          onClick={() => console.log("Open Register User modal")}
          className="inline-flex items-center justify-center gap-2 bg-[#1D3B2D] hover:bg-[#162E23] text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register User</span>
        </button>
      </div>

      {/* 表格卡片 */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-200 text-xs font-semibold text-gray-500">
                <th className="py-3.5 px-6">User Id</th>
                <th className="py-3.5 px-6">Full Name</th>
                <th className="py-3.5 px-6">Email</th>
                <th className="py-3.5 px-6">Role</th>
                <th className="py-3.5 px-6">Account Status</th>
                <th className="py-3.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {users.map((user) => {
                const isActive = user.status === "Active";
                return (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50/60 transition"
                  >
                    <td className="py-4 px-6 font-semibold text-gray-900">
                      {user.id}
                    </td>
                    <td className="py-4 px-6 text-gray-700">{user.fullName}</td>
                    <td className="py-4 px-6 text-gray-600">{user.email}</td>
                    <td className="py-4 px-6 text-gray-700">{user.role}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          isActive
                            ? "bg-[#E3F3EA] text-[#1D5E3A]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? "bg-[#228B54]" : "bg-gray-400"
                          }`}
                        />
                        {user.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <button
                        onClick={() => toggleUserStatus(user.id)}
                        className={`text-xs font-semibold transition cursor-pointer ${
                          isActive
                            ? "text-[#9A4A28] hover:text-[#7A3519]"
                            : "text-[#1D5E3A] hover:text-[#144329]"
                        }`}
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="h-6 bg-white border-t border-gray-100" />
      </div>
    </div>
  );
}

export default UserManagement;