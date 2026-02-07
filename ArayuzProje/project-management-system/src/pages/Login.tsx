import { useState } from "react";
import { api } from "../api/client";
import { setSession, getRole } from "../auth/session";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const r = await api.post("/api/Students/login", { email, password });
      setSession(r.data.token);
      nav(getRole() === "Admin" ? "/admin" : "/student", { replace: true });
    } catch (ex: any) {
      const data = ex.response?.data;
      const msg = typeof data === "object" && data?.message ? data.message : (typeof data === "string" ? data : "Giriş başarısız");
      const status = typeof data === "object" && data?.status ? data.status : null;
      if (status === "Pending") {
        setErr("⏳ " + msg);
      } else if (status === "Rejected") {
        setErr("❌ " + msg);
      } else {
        setErr(msg);
      }
    }
  }

  return (
    <div className="min-h-[calc(100dvh-64px)] grid place-items-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <form 
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-3xl border border-white/20 bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-xl p-10 shadow-2xl relative z-10 animate-in zoom-in-95 duration-300"
      >
        {/* Logo/Icon */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 mb-4 shadow-lg shadow-indigo-500/30">
            <span className="text-4xl">🔐</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
            Hoş Geldiniz
          </h1>
          <p className="text-white/60 text-sm">Hesabınıza giriş yapın</p>
        </div>

        {/* Error Message */}
        {err && (
          <div className="mb-6 rounded-xl bg-rose-600/20 border border-rose-500/30 text-rose-300 px-4 py-3 flex items-start gap-3 animate-in slide-in-from-top-2">
            <span className="text-lg">⚠️</span>
            <div>
              <p className="font-medium text-sm">Hata</p>
              <p className="text-sm text-rose-200/80">{err}</p>
            </div>
          </div>
        )}

        {/* Email Input */}
        <label className="block mb-5">
          <span className="text-sm font-medium text-white/80 mb-2 block flex items-center gap-2">
            <span>📧</span>
            <span>Email Adresi</span>
          </span>
          <input 
            className="mt-1 w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400 focus:bg-white/15 focus:ring-2 focus:ring-indigo-400/20 transition-all placeholder:text-white/30"
            type="email" 
            placeholder="ornek@email.com" 
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </label>

        {/* Password Input */}
        <label className="block mb-6">
          <span className="text-sm font-medium text-white/80 mb-2 block flex items-center gap-2">
            <span>🔑</span>
            <span>Şifre</span>
          </span>
          <input 
            className="mt-1 w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400 focus:bg-white/15 focus:ring-2 focus:ring-indigo-400/20 transition-all placeholder:text-white/30"
            type="password" 
            placeholder="••••••••" 
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </label>

        {/* Remember & Forgot Password */}
        <div className="flex items-center justify-between mb-6 text-sm">
          <label className="flex items-center gap-2 cursor-pointer group">
            <input 
              type="checkbox" 
              className="w-4 h-4 rounded border-white/20 bg-white/10 text-indigo-600 focus:ring-2 focus:ring-indigo-400/20"
            />
            <span className="text-white/60 group-hover:text-white/80 transition-colors">Beni Hatırla</span>
          </label>
          <a href="#" className="text-indigo-400 hover:text-indigo-300 transition-colors">
            Şifremi Unuttum?
          </a>
        </div>

        {/* Submit Button */}
        <button 
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-[0.98] transition-all duration-200 px-4 py-3 font-semibold shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 group"
        >
          <span>🚀</span>
          <span>Giriş Yap</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </button>

        {/* Register Link */}
        <div className="mt-6 text-center text-sm">
          <span className="text-white/60">Hesabınız yok mu? </span>
          <a href="/register" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
            Kayıt Olun
          </a>
        </div>

        {/* Divider */}
        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 px-3 text-white/50">
              veya
            </span>
          </div>
        </div>

        {/* Social Login Options */}
        <div className="grid grid-cols-2 gap-3">
          <button 
            type="button"
            className="rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 px-4 py-2.5 transition-all duration-200 flex items-center justify-center gap-2 text-sm"
          >
            <span>🔷</span>
            <span>Google</span>
          </button>
          <button 
            type="button"
            className="rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 px-4 py-2.5 transition-all duration-200 flex items-center justify-center gap-2 text-sm"
          >
            <span>📘</span>
            <span>Microsoft</span>
          </button>
        </div>
      </form>
    </div>
  );
}
