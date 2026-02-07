import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { Link } from "react-router-dom";
import { getUserName } from "../../auth/session";

type Project = { 
  id: number; 
  name: string; 
  description?: string; 
  durationDays?: number;
  deadline?: string | null;
};

type Stats = {
  totalProjects: number;
  totalStudents: number;
  pendingApplications: number;
  approvedStudents: number;
};

export default function AdminDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalProjects: 0,
    totalStudents: 0,
    pendingApplications: 0,
    approvedStudents: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [projectsRes, studentsRes] = await Promise.all([
        api.get<Project[]>("/api/Projects"),
        api.get<any[]>("/api/Students/all"),
      ]);

      const projectsList = projectsRes.data ?? [];
      const studentsList = studentsRes.data ?? [];

      setProjects(projectsList.slice(0, 6)); // İlk 6 proje
      
      setStats({
        totalProjects: projectsList.length,
        totalStudents: studentsList.length,
        pendingApplications: studentsList.filter((s) => 
          (s.accountStatus ?? s.status ?? s.accountState) === 0 || 
          (s.accountStatus ?? s.status ?? s.accountState) === "Pending"
        ).length,
        approvedStudents: studentsList.filter((s) => 
          (s.accountStatus ?? s.status ?? s.accountState) === 1 || 
          (s.accountStatus ?? s.status ?? s.accountState) === "Approved"
        ).length,
      });
    } finally {
      setLoading(false);
    }
  }

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("tr-TR");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-indigo-500 border-r-transparent"></div>
          <p className="mt-4 text-white/60">Yükleniyor…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent mb-2">
          🎯 Hoş Geldin, {getUserName() || "Admin"}
        </h1>
        <p className="text-white/60">Proje yönetim sistemine hoş geldiniz</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Projects */}
        <Link to="/admin/projects">
          <div className="group rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-600/20 to-indigo-600/5 p-6 backdrop-blur-sm hover:border-indigo-400/30 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="text-4xl">📋</div>
              <div className="text-xs font-medium text-indigo-300 bg-indigo-500/20 px-2 py-1 rounded-full">
                Toplam
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-1">
              {stats.totalProjects}
            </div>
            <div className="text-sm text-white/60 group-hover:text-white/80 transition-colors">
              Aktif Proje
            </div>
          </div>
        </Link>

        {/* Total Students */}
        <Link to="/admin/students">
          <div className="group rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-600/20 to-emerald-600/5 p-6 backdrop-blur-sm hover:border-emerald-400/30 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="text-4xl">👥</div>
              <div className="text-xs font-medium text-emerald-300 bg-emerald-500/20 px-2 py-1 rounded-full">
                Kayıtlı
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-1">
              {stats.totalStudents}
            </div>
            <div className="text-sm text-white/60 group-hover:text-white/80 transition-colors">
              Toplam Öğrenci
            </div>
          </div>
        </Link>

        {/* Pending Applications */}
        <Link to="/admin/students">
          <div className="group rounded-2xl border border-white/10 bg-gradient-to-br from-amber-600/20 to-amber-600/5 p-6 backdrop-blur-sm hover:border-amber-400/30 hover:shadow-xl hover:shadow-amber-500/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="text-4xl">⏳</div>
              <div className="text-xs font-medium text-amber-300 bg-amber-500/20 px-2 py-1 rounded-full animate-pulse">
                Bekliyor
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-1">
              {stats.pendingApplications}
            </div>
            <div className="text-sm text-white/60 group-hover:text-white/80 transition-colors">
              Bekleyen Başvuru
            </div>
          </div>
        </Link>

        {/* Approved Students */}
        <Link to="/admin/students">
          <div className="group rounded-2xl border border-white/10 bg-gradient-to-br from-purple-600/20 to-purple-600/5 p-6 backdrop-blur-sm hover:border-purple-400/30 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="text-4xl">✅</div>
              <div className="text-xs font-medium text-purple-300 bg-purple-500/20 px-2 py-1 rounded-full">
                Onaylı
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-1">
              {stats.approvedStudents}
            </div>
            <div className="text-sm text-white/60 group-hover:text-white/80 transition-colors">
              Onaylı Öğrenci
            </div>
          </div>
        </Link>
      </div>

      {/* Recent Projects Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>🚀</span>
            <span>Son Projeler</span>
          </h2>
          <Link 
            to="/admin/projects"
            className="text-indigo-400 hover:text-indigo-300 transition-colors text-sm font-medium flex items-center gap-1"
          >
            <span>Tümünü Gör</span>
            <span>→</span>
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div 
              key={p.id}
              className="group rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/[0.02] p-6 backdrop-blur-sm hover:border-white/20 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 hover:-translate-y-1"
            >
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                  {p.name}
                </h3>
              </div>
              
              <p className="text-sm text-white/70 mb-4 line-clamp-2 min-h-[40px]">
                {p.description || "📝 Açıklama bulunmuyor"}
              </p>
              
              <div className="flex items-center justify-between text-xs text-white/50 pt-4 border-t border-white/10">
                <div className="flex items-center gap-1">
                  <span>📆</span>
                  <span>{formatDate(p.deadline)}</span>
                </div>
                {p.durationDays && (
                  <div className="flex items-center gap-1">
                    <span>⏱️</span>
                    <span>{p.durationDays} gün</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {!projects.length && (
            <div className="col-span-full text-center py-16 rounded-2xl border border-white/10 bg-white/5">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-xl text-white/60">Henüz proje yok</p>
              <p className="text-sm text-white/40 mt-2">Yeni proje eklemek için Projeler sayfasına gidin</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/[0.02] p-6 backdrop-blur-sm">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span>⚡</span>
          <span>Hızlı İşlemler</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/admin/projects"
            className="rounded-xl bg-gradient-to-r from-indigo-600/80 to-purple-600/80 hover:from-indigo-500 hover:to-purple-500 border border-indigo-400/30 p-4 transition-all duration-200 flex items-center gap-3 group"
          >
            <div className="text-2xl">➕</div>
            <div>
              <div className="font-medium text-white">Yeni Proje Ekle</div>
              <div className="text-xs text-white/70">Proje oluştur ve yönet</div>
            </div>
          </Link>

          <Link
            to="/admin/students"
            className="rounded-xl bg-gradient-to-r from-emerald-600/80 to-green-600/80 hover:from-emerald-500 hover:to-green-500 border border-emerald-400/30 p-4 transition-all duration-200 flex items-center gap-3 group"
          >
            <div className="text-2xl">👥</div>
            <div>
              <div className="font-medium text-white">Öğrencileri Yönet</div>
              <div className="text-xs text-white/70">Başvuruları incele ve onayla</div>
            </div>
          </Link>

          <button
            onClick={loadData}
            className="rounded-xl bg-gradient-to-r from-slate-600/80 to-slate-700/80 hover:from-slate-500 hover:to-slate-600 border border-slate-400/30 p-4 transition-all duration-200 flex items-center gap-3 group"
          >
            <div className="text-2xl group-hover:rotate-180 transition-transform duration-500">🔄</div>
            <div>
              <div className="font-medium text-white">Verileri Yenile</div>
              <div className="text-xs text-white/70">Güncel istatistikleri al</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
