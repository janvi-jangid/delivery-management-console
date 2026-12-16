
import { useState } from "react";
import axios from "axios";
import { Mail, Lock, Eye, EyeOff, ArrowRight, CalendarDays } from "lucide-react";

export default function Login({ onLogin }) {
  const [role, setRole] = useState("Admin");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(""); setBusy(true);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth/login`, { email, password, role: role.toUpperCase() });
      onLogin(data.data);
    } catch (e) { setError(e.response?.data?.message || "Unable to sign in. Check the API connection and your credentials."); }
    finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FFF8ED] p-5">
      <section className="w-full max-w-md rounded-3xl bg-white shadow-xl border border-[#EDE4D6] overflow-hidden">
        <div className="h-2 bg-[#E99A24]" />

        <div className="p-8 sm:p-10">
          <div className="flex justify-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF1D8] flex items-center justify-center">
              <CalendarDays className="text-[#D88A13]" size={28} />
            </div>
          </div>

          <div className="text-center mb-8">
            <p className="text-sm font-bold tracking-[0.2em] text-[#B77A1D] mb-3">
              DELIVERY OPERATIONS
            </p>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#25352E]">
              Welcome Back
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Sign in to your operations console
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F7F0E4] mb-7">
            {["Admin", "Rider"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRole(item)}
                className={`py-3 rounded-lg text-sm font-semibold transition ${
                  role === item
                    ? "bg-[#E99A24] text-white shadow-sm"
                    : "text-gray-600 hover:bg-white/70"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-[#34443B] mb-2">
                Email Address
              </label>

              <div className="flex items-center border border-[#E8E0D4] rounded-xl px-4 focus-within:ring-2 focus-within:ring-[#E99A24]/30">
                <Mail size={18} className="text-gray-400" />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  className="w-full py-3.5 px-3 outline-none bg-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#34443B] mb-2">
                Password
              </label>

              <div className="flex items-center border border-[#E8E0D4] rounded-xl px-4 focus-within:ring-2 focus-within:ring-[#E99A24]/30">
                <Lock size={18} className="text-gray-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full py-3.5 px-3 outline-none bg-transparent text-sm"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="text-right">
              <button
                type="button"
                className="text-sm font-medium text-[#B77A1D] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-[#E99A24] hover:bg-[#D88A13] text-white font-semibold rounded-xl py-3.5 transition shadow-md shadow-orange-900/10"
            >
              {busy ? "Signing in…" : `Sign In as ${role}`}
              <ArrowRight size={18} />
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-7">
            Secure delivery operations management
          </p>
        </div>
      </section>
    </main>
  );
}
