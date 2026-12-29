import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Plus, ChevronDown, AlertCircle } from "lucide-react";

function RegisterUser() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    role: "",
    password: "",
    confirmPassword: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear the specific field's error as the user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const validateForm = () => {
    const errors = {};
    // Only allow @gmail.com, @hotmail.com, @outlook.com, or @yahoo.com (case-insensitive)
    const emailRegex = /^[^\s@]+@(gmail|hotmail|outlook|yahoo)\.com$/i;

    if (!formData.fullName.trim()) {
        errors.fullName = "Enter the user's full name.";
    }

    if (!formData.email.trim() || !emailRegex.test(formData.email.trim())) {
        errors.email = "Email must end with @gmail.com, @hotmail.com, @outlook.com, or @yahoo.com.";
    }

    if (!formData.role) {
        errors.role = "Select a role.";
    }

    if (!formData.password) {
        errors.password = "Enter a temporary password.";
    }

    if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword =
        "Passwords don't match. Re-enter the temporary password.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    if (!validateForm()) {
      return;
    }

    setLoading(true); //Prevent users from submitting multiple times

    try {
      // Send POST request to Spring Boot backend to register the user
      const response = await fetch("http://localhost:8080/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ //Converts JavaScript object into JSON
          fullName: formData.fullName.trim(), // trim(): removes whitespace from both ends of a string
          email: formData.email.trim(),
          role: formData.role,
          password: formData.password,
          accountStatus: "Active",
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        setServerError(errData.message || "Failed to register user.");
        return;
      }

      navigate("/admin/users");
    } catch (err) {
      setServerError(
        "Cannot connect to server. Please make sure Spring Boot is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const InlineError = ({ message }) => { //display an error message beside a form field, such as an invalid email or missing password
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
      {/* Breadcrumb & Page Title */}
      <div className="mb-8">
        <nav className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
          <Link to="/admin/users" className="hover:text-gray-800 transition">
            User Management
          </Link>
          <span>/</span>
          <span className="font-semibold text-gray-900">Register User</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
          Register User
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Create a new user account.
        </p>
      </div>

      {/* Form (noValidate disables browser default tooltips) */}
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* ================= LEFT CARD: User Registration Form ================= */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8">
            <div className="border-b border-gray-100 pb-4 mb-6">
              <h2 className="text-lg font-bold text-[#111827]">
                User Registration Form
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Enter the required information to create a new user account.
              </p>
            </div>

            <div className="space-y-5">
              {/* Full Name */}
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                  <label
                    htmlFor="fullName"
                    className="text-sm font-semibold text-[#1F2937]"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <InlineError message={fieldErrors.fullName} />
                </div>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className="w-full px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
              </div>

              {/* Email Address */}
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                  <label
                    htmlFor="email"
                    className="text-sm font-semibold text-[#1F2937]"
                  >
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <InlineError message={fieldErrors.email} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className="w-full px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
              </div>

              {/* Role */}
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                  <label
                    htmlFor="role"
                    className="text-sm font-semibold text-[#1F2937]"
                  >
                    Role <span className="text-red-500">*</span>
                  </label>
                  <InlineError message={fieldErrors.role} />
                </div>
                <div className="relative">
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="w-full appearance-none px-4 py-2.5 pr-10 text-sm text-black bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                  >
                    <option value="" disabled className="bg-white text-black">
                      Select a role
                    </option>

                    <option value="CDE" className="bg-white text-black">
                      Customs Declaration Executive
                    </option>

                    <option value="CCM" className="bg-white text-black">
                      Customs Clearance Manager
                    </option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>
          </div>

          {/* ================= RIGHT CARD: Security Information ================= */}
          <div className="flex flex-col">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8">
              <div className="border-b border-gray-100 pb-4 mb-6">
                <h2 className="text-lg font-bold text-[#111827]">
                  Security Information
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Set a temporary password for the new user&apos;s account.
                </p>
              </div>

              <div className="space-y-5">
                {/* Temporary Password */}
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                    <label
                      htmlFor="password"
                      className="text-sm font-semibold text-[#1F2937]"
                    >
                      Temporary Password <span className="text-red-500">*</span>
                    </label>
                    <InlineError message={fieldErrors.password} />
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter temporary password"
                      className="w-full px-4 py-2.5 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
                    >
                      {showPassword ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
                    <label
                      htmlFor="confirmPassword"
                      className="text-sm font-semibold text-[#1F2937]"
                    >
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <InlineError message={fieldErrors.confirmPassword} />
                  </div>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter temporary password"
                      className="w-full px-4 py-2.5 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      aria-label="Toggle confirm password visibility"
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Required fields note */}
            <p className="text-xs text-gray-500 mt-3 ml-1">
              <span className="text-red-500">*</span> Required fields
            </p>

            {/* Server Error (only for backend/network issues like duplicate email) */}
            {serverError && (
              <div className="mt-3 p-3 text-xs text-[#B4534B] bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => navigate("/admin/users")}
                className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 rounded-lg transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{loading ? "Registering..." : "Register User"}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default RegisterUser;