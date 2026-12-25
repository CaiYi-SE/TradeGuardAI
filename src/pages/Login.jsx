import { useState } from "react";
import { useNavigate } from "react-router-dom"; // 1. 导入跳转 Hook
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import logo from "../assets/tradeguardai-logo.png";

function Login() {
  const navigate = useNavigate(); // 2. 初始化 navigate
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(""); // 3. 显示登录错误提示
  const [loading, setLoading] = useState(false); // 4. 防止重复点击

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid User ID or password");
        return;
      }

      // 保存当前登录用户信息（供 Header 和权限判断使用）
      localStorage.setItem("user", JSON.stringify(data));

      // 根据角色跳转不同页面
      if (data.role === "System Administrator" || data.role === "Admin") {
        navigate("/admin/users");
      } else if (data.role === "CDE" || data.role === "Executives") {
        navigate("/cde/shipments");
      } else if (data.role === "CCM" || data.role === "Manager") {
        navigate("/ccm/dashboard");
      } else {
        navigate("/admin/users");
      }
    } catch (err) {
      setError("Cannot connect to server. Please make sure Spring Boot is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row font-sans">
      {/* ================= LEFT PANEL ================= */}
      <div className="w-full lg:w-[43%] bg-[#132920] text-white flex flex-col justify-center px-8 sm:px-12 lg:px-14 py-12">
        <div className="max-w-md mx-auto w-full">
          {/* Headline */}
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight mb-10">
            Intelligent Trade
            <br />
            Document Verification{" "}
            <span className="text-[#9FD6B9]">&amp;</span>
            <br />
            <span className="text-[#9FD6B9]">Anomaly Detection</span>
          </h1>

          {/* Illustration Card */}
          <div className="border border-[#2A4C3E] bg-[#163025]/60 rounded-2xl p-6 sm:p-8 flex items-center justify-center">
            <svg
              viewBox="0 0 380 230"
              className="w-full h-auto max-w-[340px]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Soft Globe Background */}
              <circle
                cx="190"
                cy="115"
                r="82"
                fill="#1D3E30"
                stroke="#376451"
                strokeWidth="1"
              />
              {/* Globe Wireframe Lines */}
              <ellipse
                cx="190"
                cy="115"
                rx="42"
                ry="82"
                stroke="#376451"
                strokeWidth="0.8"
                strokeOpacity="0.6"
              />
              <ellipse
                cx="190"
                cy="115"
                rx="82"
                ry="32"
                stroke="#376451"
                strokeWidth="0.8"
                strokeOpacity="0.6"
              />
              <line
                x1="108"
                y1="115"
                x2="272"
                y2="115"
                stroke="#376451"
                strokeWidth="0.8"
                strokeOpacity="0.6"
              />

              {/* Dotted Orbital Paths */}
              <ellipse
                cx="190"
                cy="115"
                rx="145"
                ry="42"
                transform="rotate(-18 190 115)"
                stroke="#7FB89C"
                strokeWidth="1.2"
                strokeDasharray="3 5"
                strokeOpacity="0.7"
              />
              <ellipse
                cx="190"
                cy="115"
                rx="132"
                ry="36"
                transform="rotate(22 190 115)"
                stroke="#7FB89C"
                strokeWidth="1.2"
                strokeDasharray="3 5"
                strokeOpacity="0.55"
              />

              {/* Glowing Nodes */}
              <circle cx="88" cy="148" r="3" fill="#B5F0D2" />
              <circle cx="298" cy="86" r="3" fill="#B5F0D2" />
              <circle cx="255" cy="176" r="2.5" fill="#B5F0D2" />
              <circle cx="118" cy="70" r="2.5" fill="#B5F0D2" />

              {/* Center Shield */}
              <path
                d="M190 42L244 62V114C244 150 221 178 190 191C159 178 136 150 136 114V62L190 42Z"
                fill="#1D3E30"
                stroke="#85C7A5"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M190 50L236 67V113C236 144 216 168 190 180C164 168 144 144 144 113V67L190 50Z"
                fill="#356651"
                fillOpacity="0.45"
                stroke="#AEE4C7"
                strokeWidth="1"
              />

              {/* White Document inside Shield */}
              <path
                d="M167 78H201L215 92V148C215 151 212.5 153 210 153H167C164.5 153 162 151 162 148V83C162 80 164.5 78 167 78Z"
                fill="#FFFFFF"
              />
              <path d="M201 78V92H215L201 78Z" fill="#CFEAE0" />
              {/* Document Lines */}
              <rect x="172" y="102" width="32" height="3.5" rx="1.75" fill="#9CB6AA" />
              <rect x="172" y="113" width="24" height="3.5" rx="1.75" fill="#9CB6AA" />
              <rect x="172" y="124" width="30" height="3.5" rx="1.75" fill="#9CB6AA" />
              <rect x="172" y="135" width="18" height="3.5" rx="1.75" fill="#9CB6AA" />

              {/* Checkmark Badge */}
              <circle
                cx="222"
                cy="148"
                r="14"
                fill="#E2F7EC"
                stroke="#163025"
                strokeWidth="3"
              />
              <path
                d="M216.5 148L220.5 152L228 144"
                stroke="#163025"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Top-Right Package Box Icon */}
              <g transform="translate(274, 48)">
                <path
                  d="M14 0L28 8V23L14 31L0 23V8L14 0Z"
                  fill="#183629"
                  stroke="#9FD6B9"
                  strokeWidth="1.5"
                />
                <path d="M14 0V15M14 15L28 8M14 15L0 8" stroke="#9FD6B9" strokeWidth="1.2" />
                <path d="M14 15V31" stroke="#9FD6B9" strokeWidth="1.2" />
              </g>

              {/* Bottom-Left Cargo Ship Icon */}
              <g transform="translate(52, 146)">
                <path
                  d="M2 16H36L31 24H7L2 16Z"
                  fill="#183629"
                  stroke="#9FD6B9"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <rect x="8" y="9" width="7" height="7" stroke="#9FD6B9" strokeWidth="1.2" />
                <rect x="15" y="9" width="7" height="7" stroke="#9FD6B9" strokeWidth="1.2" />
                <rect x="22" y="11" width="6" height="5" stroke="#9FD6B9" strokeWidth="1.2" />
                <rect x="11" y="4" width="6" height="5" stroke="#9FD6B9" strokeWidth="1.2" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* ================= RIGHT PANEL ================= */}
      <div className="w-full lg:w-[57%] bg-white flex flex-col justify-between px-8 sm:px-14 lg:px-20 py-8 min-h-screen lg:min-h-0">
        {/* Top-Right Logo */}
        <div className="flex justify-end w-full">
          <img
            src={logo}
            alt="TradeGuard AI Logo"
            className="h-11 sm:h-13 object-contain"
          />
        </div>

        {/* Center Login Form */}
        <div className="w-full max-w-[400px] mx-auto my-auto py-10">
          <h2 className="text-4xl font-bold text-[#111827] tracking-tight">
            Welcome
          </h2>
          <p className="text-sm text-[#6B7280] mt-2 mb-8">
            Sign in to your TradeGuard AI workspace.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* User Id Input */}
            <div>
              <label
                htmlFor="userId"
                className="block text-sm font-semibold text-[#1F2937] mb-2"
              >
                User Id
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#9CA3AF]">
                  <Mail className="w-5 h-5" />
                </span>
                <input
                  id="userId"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter User Id"
                  required
                  className="w-full pl-11 pr-4 py-3 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-[#1F2937] mb-2"
              >
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#9CA3AF]">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-11 pr-11 py-3 text-sm text-[#111827] placeholder-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E3B2E] focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#374151] transition"
                >
                  {showPassword ? (
                    <Eye className="w-5 h-5" />
                  ) : (
                    <EyeOff className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
                {error}
              </div>
            )}

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#1D3B2D] hover:bg-[#162E23] disabled:opacity-60 text-white font-semibold text-sm py-3.5 px-6 rounded-xl flex items-center justify-between transition duration-150 cursor-pointer"
            >
              <span className="w-5" />
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Footer */}
        <footer className="text-center text-xs text-[#6B7280] pt-4">
          © 2026 TradeGuard AI | Developed for Zaewe Forwarding Sdn. Bhd.
        </footer>
      </div>
    </div>
  );
};

export default Login;