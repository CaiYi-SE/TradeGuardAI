import React, { useState, useEffect } from "react";
import { Plus, Info, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

function UserManagement() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userToDeactivate, setUserToDeactivate] = useState(null);

  // 1. Fetch users from Spring Boot (hide System Administrator accounts)
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("http://localhost:8080/api/users");

      if (!response.ok) {
        throw new Error("Failed to fetch users from server.");
      }

      const data = await response.json();
      const nonAdminUsers = data.filter(
        (u) => u.role !== "System Administrator" && u.role !== "Admin"
      );
      setUsers(nonAdminUsers);
    } catch (err) {
      setError(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // 2. Toggle account status in the database
  const toggleUserStatus = async (userId) => {
    try {
      const response = await fetch(
        `http://localhost:8080/api/users/${userId}/toggle-status`,
        {
          method: "PATCH",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update user status.");
      }

      const updatedUser = await response.json();

      setUsers((prev) =>
        prev.map((u) => (u.userId === userId ? updatedUser : u))
      );
    } catch (err) {
      setError("Failed to update user status. Please try again.");
    }
  };

  // Show confirmation modal for Deactivate; toggle directly for Activate
  const handleActionClick = (user) => {
    if (user.accountStatus === "Active") {
      setUserToDeactivate(user);
    } else {
      toggleUserStatus(user.userId);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!userToDeactivate) return;
    const targetId = userToDeactivate.userId;
    setUserToDeactivate(null);
    await toggleUserStatus(targetId);
  };

  return (
    <div className="w-full">
      {/* Page Header & Button */}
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
          onClick={() => navigate("/admin/users/register")}
          className="inline-flex items-center justify-center gap-2 bg-[#1D3B2D] hover:bg-[#162E23] text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register User</span>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {/* Table Card */}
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
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-500">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-500">
                    No users found in database.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isActive = user.accountStatus === "Active";
                  return (
                    <tr
                      key={user.userId}
                      className="hover:bg-gray-50/60 transition"
                    >
                      <td className="py-4 px-6 font-semibold text-gray-900">
                        {user.userId}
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
                          {user.accountStatus}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => handleActionClick(user)}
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
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="h-6 bg-white border-t border-gray-100" />
      </div>

      {/* ================= Confirmation Modal ================= */}
      {userToDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            {/* Header Row */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-[#1D3B2D] shrink-0" />
                <h2 className="text-base font-bold text-[#111827]">
                  Deactivate Account?
                </h2>
              </div>
              <button
                onClick={() => setUserToDeactivate(null)}
                aria-label="Close modal"
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body Message */}
            <p className="text-sm text-gray-600 mt-3 pl-7 leading-relaxed">
              Are you sure you want to deactivate{" "}
              <span className="font-semibold text-gray-900">
                {userToDeactivate.fullName}
              </span>
              &apos;s account? They will no longer be able to log in until the account is
              reactivated.
            </p>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setUserToDeactivate(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeactivate}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] rounded-lg transition cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserManagement;