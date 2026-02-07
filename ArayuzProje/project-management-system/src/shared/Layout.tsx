import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import { clearSession, getRole } from "../auth/session";

export default function Layout() {
  const role = getRole();
  const nav = useNavigate();

  const linkCls =
    "px-2 py-1 rounded-lg text-sm hover:text-white/90 hover:bg-white/5 transition";
  const activeCls = ({ isActive }: { isActive: boolean }) =>
    `${linkCls} ${isActive ? "bg-white/10 text-white" : "text-white/70"}`;

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      {/* Topbar */}
      <header className="sticky top-0 z-10 border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="px-6 py-4 flex items-center gap-6">
          <NavLink to="/" className="font-semibold tracking-wide text-white">
            PM System
          </NavLink>

          <nav className="flex gap-2">
            {role === "Admin" && (
              <>
                <NavLink to="/admin" className={activeCls}>Admin</NavLink>
                <NavLink to="/admin/students" className={activeCls}>Öğrenciler</NavLink>
                <NavLink to="/admin/projects" className={activeCls}>Projeler</NavLink>
                <NavLink to="/admin/technologies" className={activeCls}>Teknolojiler</NavLink>
              </>
            )}

            {role === "Student" && (
              <>
                <NavLink to="/student" className={activeCls}>Projeler</NavLink>
                <NavLink to="/student/applications" className={activeCls}>Başvurularım</NavLink>
              </>
            )}
          </nav>

          <div className="ml-auto">
            {!role ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl px-3 py-1.5 bg-white/10 hover:bg-white/20 transition"
                >
                  Giriş
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 transition"
                >
                  Hesap Oluştur
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {role === "Student" && (
                  <Link
                    to="/student/profile"
                    className="rounded-xl px-3 py-1.5 bg-white/10 hover:bg-white/20 transition flex items-center gap-1.5"
                  >
                    👤 Profil
                  </Link>
                )}
                <button
                  className="rounded-xl px-3 py-1.5 bg-rose-600 hover:bg-rose-700 transition"
                  onClick={() => {
                    clearSession();
                    nav("/login", { replace: true });
                  }}
                >
                  Çıkış
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
