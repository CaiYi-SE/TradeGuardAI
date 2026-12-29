import React, { useState } from "react";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, Info, X } from "lucide-react";

function Profile() {
  const storedUser = localStorage.getItem("user");
  const initialUser = storedUser ? JSON.parse(storedUser) : null;

  const [user, setUser] = useState(initialUser);
  const [email, setEmail] = useState(initialUser?.email || "");
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState({});
  const [pwServerError, setPwServerError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // Confirmation modal state: null | "email" | "password"
  const [confirmAction, setConfirmAction] = useState(null);

  // Step 1: Validate Email -> Open Confirmation Modal
  const handleEmailSubmit = (e) => {
    e.preventDefault();
    setEmailError("");
    setEmailSuccess("");

    const trimmed = email.trim();
    const emailRegex = /^[^\s@]+@(gmail|hotmail|outlook|yahoo)\.com$/i;
    if (!trimmed || !emailRegex.test(trimmed)) {
      setEmailError(
        "Email must end with @gmail.com, @hotmail.com, @outlook.com, or @yahoo.com."
      );
      return;
    }

    setConfirmAction("email");
  };

  // Step 2: Execute Email Update after Confirm
  const executeSaveEmail = async () => {
    setConfirmAction(null);
    setSavingEmail(true);
    setEmailError("");
    setEmailSuccess("");

    try {
      const response = await fetch(
        `http://localhost:8080/api/users/${user.userId}/profile`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: user.fullName,
            email: email.trim(),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setEmailError(data.message || "Failed to update email.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(data));
      setUser(data);
      setEmail(data.email);
      setEmailSuccess("Profile updated successfully.");
    } catch (err) {
      setEmailError(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setSavingEmail(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    if (pwErrors[name]) {
      setPwErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (pwServerError) setPwServerError("");
    if (pwSuccess) setPwSuccess("");
  };

  // Validate fields AND verify current password simultaneously before opening modal
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwServerError("");
    setPwSuccess("");

    const errors = {};
    if (!passwords.currentPassword) {
      errors.currentPassword = "Enter your current password.";
    }
    if (!passwords.newPassword) {
      errors.newPassword = "Enter a new password.";
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      errors.confirmPassword = "Passwords don't match.";
    }

    // Check current password with backend even if other fields have errors
    if (passwords.currentPassword) {
      try {
        const response = await fetch(
          `http://localhost:8080/api/users/${user.userId}/verify-password`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              oldPassword: passwords.currentPassword,
            }),
          }
        );

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          errors.currentPassword =
            data.message ||
            "Current password is not the same as the previous password.";
        }
      } catch (err) {
        setPwServerError(
          "Cannot connect to server. Please make sure Spring Boot is running."
        );
        setPwErrors(errors);
        return;
      }
    }

    setPwErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // All checks passed -> open confirmation modal
    setConfirmAction("password");
  };

  // Step 2: Execute Password Update after Confirm
  const executeUpdatePassword = async () => {
    setConfirmAction(null);
    setSavingPw(true);
    setPwServerError("");
    setPwSuccess("");

    try {
      const response = await fetch(
        `http://localhost:8080/api/users/${user.userId}/password`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            oldPassword: passwords.currentPassword,
            newPassword: passwords.newPassword,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = data.message || "Failed to update password.";
        // Show mismatch error right beside the "Current password" label
        if (
          msg.toLowerCase().includes("current password") ||
          msg.toLowerCase().includes("previous password")
        ) {
          setPwErrors((prev) => ({
            ...prev,
            currentPassword:
              "Current password is not the same as the previous password.",
          }));
        } else {
          setPwServerError(msg);
        }
        return;
      }

      setPwSuccess("Password updated successfully.");
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setPwServerError(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setSavingPw(false);
    }
  };

  const InlineError = ({ message }) => {
    if (!message) return null;
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B4534B]">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{message}</span>
      </span>
    );
  };

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-wider text-[#2F6A4F] uppercase flex items-center gap-1.5 mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F6A4F]" />
          Account Settings
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
          Profile
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Manage your personal information and password.
        </p>
      </div>

      {/* Two-Column Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* ================= LEFT CARD: Personal Information ================= */}
        <form
          onSubmit={handleEmailSubmit}
          noValidate
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8"
        >
          <div className="border-b border-gray-100 pb-4 mb-6">
            <h2 className="text-lg font-bold text-[#111827]">
              Personal Information
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Update your contact details.
            </p>
          </div>

          <div className="space-y-5">
            {/* User Id (Read-only) */}
            <div>
              <label className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                User Id
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={user?.userId || ""}
                  disabled
                  className="w-full px-4 py-2.5 pr-10 text-sm text-gray-500 bg-[#F3F5F4] border border-gray-200 rounded-xl cursor-not-allowed"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Role (Read-only) */}
            <div>
              <label className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                Role
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={user?.role || ""}
                  disabled
                  className="w-full px-4 py-2.5 pr-10 text-sm text-gray-500 bg-[#F3F5F4] border border-gray-200 rounded-xl cursor-not-allowed"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Full name (Read-only) */}
            <div>
              <label className="block text-sm font-semibold text-[#1F2937] mb-1.5">
                Full name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={user?.fullName || ""}
                  disabled
                  className="w-full px-4 py-2.5 pr-10 text-sm text-gray-500 bg-[#F3F5F4] border border-gray-200 rounded-xl cursor-not-allowed"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Email (Editable) */}
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                <label
                  htmlFor="profileEmail"
                  className="text-sm font-semibold text-[#1F2937]"
                >
                  Email
                </label>
                <InlineError message={emailError} />
              </div>
              <input
                id="profileEmail"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError("");
                  setEmailSuccess("");
                }}
                placeholder="name@gmail.com"
                className="w-full px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
              />
              <p className="text-xs text-gray-400 mt-2">
                User Id, role and full name are read-only.
              </p>
            </div>

            {emailSuccess && (
              <div className="p-3 text-xs text-[#1D5E3A] bg-[#E3F3EA] border border-[#BFE3CE] rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{emailSuccess}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingEmail}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                {savingEmail ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>

        {/* ================= RIGHT CARD: Change Password ================= */}
        <form
          onSubmit={handlePasswordSubmit}
          noValidate
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8"
        >
          <div className="border-b border-gray-100 pb-4 mb-6">
            <h2 className="text-lg font-bold text-[#111827]">
              Change Password
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Use your current password to confirm the change.
            </p>
          </div>

          <div className="space-y-5">
            {/* Current password */}
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                <label
                  htmlFor="currentPassword"
                  className="text-sm font-semibold text-[#1F2937]"
                >
                  Current password
                </label>
                <InlineError message={pwErrors.currentPassword} />
              </div>
              <div className="relative">
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showCurrent ? "text" : "password"}
                  value={passwords.currentPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter current password"
                  className="w-full px-4 py-2.5 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  aria-label="Toggle current password visibility"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
                >
                  {showCurrent ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* New password */}
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                <label
                  htmlFor="newPassword"
                  className="text-sm font-semibold text-[#1F2937]"
                >
                  New password
                </label>
                <InlineError message={pwErrors.newPassword} />
              </div>
              <div className="relative">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showNew ? "text" : "password"}
                  value={passwords.newPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter new password"
                  className="w-full px-4 py-2.5 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label="Toggle new password visibility"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
                >
                  {showNew ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm new password */}
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="text-sm font-semibold text-[#1F2937]"
                >
                  Confirm new password
                </label>
                <InlineError message={pwErrors.confirmPassword} />
              </div>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  value={passwords.confirmPassword}
                  onChange={handlePasswordChange}
                  placeholder="Re-enter new password"
                  className="w-full px-4 py-2.5 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label="Toggle confirm password visibility"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
                >
                  {showConfirm ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {pwServerError && (
              <div className="p-3 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pwServerError}</span>
              </div>
            )}

            {pwSuccess && (
              <div className="p-3 text-xs text-[#1D5E3A] bg-[#E3F3EA] border border-[#BFE3CE] rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pwSuccess}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPw}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                {savingPw ? "Updating..." : "Update Password"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ================= Confirmation Modal ================= */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4">
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-[#1D3B2D] shrink-0" />
                <h2 className="text-base font-bold text-[#111827]">
                  {confirmAction === "email"
                    ? "Update Profile?"
                    : "Update Password?"}
                </h2>
              </div>
              <button
                onClick={() => setConfirmAction(null)}
                aria-label="Close modal"
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mt-3 pl-7 leading-relaxed">
              {confirmAction === "email"
                ? `Are you sure you want to update your email address to ${email.trim()}?`
                : "Are you sure you want to update your password? You will need to use the new password the next time you log in."}
            </p>

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={
                  confirmAction === "email"
                    ? executeSaveEmail
                    : executeUpdatePassword
                }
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

export default Profile;