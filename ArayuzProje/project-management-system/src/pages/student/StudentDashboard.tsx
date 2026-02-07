import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

type Project = {
  id: number;
  name: string;
  description?: string;
  deadline?: string | null;
  technologies?: string[];
  applicationCount?: number;
};

type MyApp = {
  id: number;
  projectId: number;
  projectName: string;
  projectDescription?: string;
  applicationDate?: string;
  status: "Pending" | "Approved" | "Rejected";
};

/** Tarihe göre durum hesapla */
function deadlineInfo(deadline?: string | null) {
  if (!deadline) return { label: null, cls: "", expired: false, daysLeft: Infinity };
  const d = new Date(deadline);
  if (isNaN(d.getTime())) return { label: null, cls: "", expired: false, daysLeft: Infinity };
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return { label: "Süre Doldu", cls: "border-rose-500/50 bg-rose-500/10", expired: true, daysLeft: days };
  if (days === 0) return { label: "Son Gün!", cls: "border-red-500/50 bg-red-500/10 ring-2 ring-red-500/20", expired: false, daysLeft: 0 };
  if (days <= 3) return { label: `Son ${days} gün`, cls: "border-orange-500/50 bg-orange-500/10", expired: false, daysLeft: days };
  return { label: null, cls: "", expired: false, daysLeft: days };
}

export default function StudentDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [apps, setApps] = useState<MyApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string>("");
  const [search, setSearch] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState<"all" | "active" | "soon" | "expired">("all");

  async function load() {
    setLoading(true);
    try {
      const [p, a] = await Promise.all([
        api.get<Project[]>("/api/Projects"),
        api.get<MyApp[]>("/api/Students/my-applications"),
      ]);
      setProjects(p.data);
      setApps(a.data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Sadece Pending + Approved sayılır
  const activeApps = useMemo(
    () => apps.filter((a) => a.status === "Pending" || a.status === "Approved"),
    [apps]
  );
  const activeCount = activeApps.length;
  const appliedMap = useMemo(() => {
    const m = new Map<number, MyApp>();
    apps.forEach((a) => m.set(a.projectId, a));
    return m;
  }, [apps]);

  const filteredProjects = useMemo(() => {
    const s = search.toLowerCase().trim();
    let list = projects;
    if (s) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(s) ||
          (p.description ?? "").toLowerCase().includes(s) ||
          (p.technologies ?? []).some((t) => t.toLowerCase().includes(s))
      );
    }
    // Tarih filtresi
    if (deadlineFilter === "active") {
      list = list.filter((p) => !deadlineInfo(p.deadline).expired);
    } else if (deadlineFilter === "soon") {
      list = list.filter((p) => {
        const info = deadlineInfo(p.deadline);
        return !info.expired && info.daysLeft <= 3;
      });
    } else if (deadlineFilter === "expired") {
      list = list.filter((p) => deadlineInfo(p.deadline).expired);
    }
    return list;
  }, [projects, search, deadlineFilter]);

  // İstatistikler
  const expiredCount = useMemo(() => projects.filter((p) => deadlineInfo(p.deadline).expired).length, [projects]);
  const soonCount = useMemo(() => projects.filter((p) => { const i = deadlineInfo(p.deadline); return !i.expired && i.daysLeft <= 3; }).length, [projects]);

  async function apply(projectId: number) {
    setMsg("");
    try {
      await api.post(`/api/Projects/${projectId}/apply`);
      setMsg("Başvuru alındı 🎉");
      await load();
    } catch (e: any) {
      setMsg(e.response?.data ?? "Başvuru sırasında hata oluştu");
    }
  }

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("tr-TR");
  };

  if (loading)
    return (
      <div className="flex items-center justify-center py-20 text-white/60">
        <span className="animate-spin mr-2">⏳</span> Yükleniyor…
      </div>
    );

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-end justify-between mb-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            📋 Projeler
          </h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-white/70 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
              Aktif Başvuru: <b className="text-indigo-400">{activeCount}/3</b>
            </div>
            <button
              onClick={load}
              className="group rounded-xl px-4 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 flex items-center gap-2 transition-all"
            >
              <span className="group-hover:rotate-180 transition-transform duration-500">
                🔄
              </span>
              Yenile
            </button>
          </div>
        </div>

        {/* Search + Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40">
              🔍
            </span>
            <input
              className="w-full rounded-xl bg-white/5 border border-white/10 pl-11 pr-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all"
              placeholder="Proje veya teknoloji ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {([
              { key: "all", label: "Tümü", count: projects.length },
              { key: "active", label: "Aktif", count: projects.length - expiredCount },
              { key: "soon", label: "⚠️ Yaklaşan", count: soonCount },
              { key: "expired", label: "Süresi Dolan", count: expiredCount },
            ] as const).map((f) => (
              <button
                key={f.key}
                onClick={() => setDeadlineFilter(f.key)}
                className={`rounded-xl px-3 py-2.5 text-sm border transition-all ${
                  deadlineFilter === f.key
                    ? "bg-indigo-600/30 border-indigo-400/50 text-indigo-300"
                    : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                }`}
              >
                {f.label} <span className="text-xs opacity-70">({f.count})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {msg && (
        <div className="mb-6 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-4 py-3 text-sm">
          {msg}
        </div>
      )}

      {/* Project Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProjects.map((p) => {
          const app = appliedMap.get(p.id);
          const hasActiveApp =
            app && (app.status === "Pending" || app.status === "Approved");
          const wasRejected = app && app.status === "Rejected";
          const info = deadlineInfo(p.deadline);
          const canApply = !app && activeCount < 3 && !info.expired;

          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-6 transition-all duration-300 ${
                info.expired
                  ? "border-rose-500/30 bg-rose-500/5 opacity-70"
                  : info.daysLeft === 0
                  ? "border-red-500/50 bg-red-500/10 ring-2 ring-red-500/20"
                  : info.daysLeft <= 3
                  ? "border-orange-400/40 bg-orange-500/5"
                  : "border-white/10 bg-white/5 hover:bg-white/10"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-xl font-semibold text-white">{p.name}</h3>
                <div className="flex items-center gap-1.5">
                  {info.label && (
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                      info.expired
                        ? "bg-rose-500/20 text-rose-300 border-rose-400/30"
                        : info.daysLeft === 0
                        ? "bg-red-500/20 text-red-300 border-red-400/30 animate-pulse"
                        : "bg-orange-500/20 text-orange-300 border-orange-400/30"
                    }`}>
                      {info.expired ? "⛔" : info.daysLeft === 0 ? "🔥" : "⚠️"} {info.label}
                    </span>
                  )}
                  {(p.applicationCount ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs border border-indigo-400/30">
                      👥 {p.applicationCount}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm text-white/70 mb-4 min-h-[48px]">
                {p.description || "Açıklama bulunmuyor"}
              </p>

              {/* Technologies */}
              <div className="flex flex-wrap gap-1 mb-3">
                {(p.technologies && p.technologies.length > 0) ? (
                  <>
                    {p.technologies.slice(0, 3).map((t, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs border border-blue-400/30"
                      >
                        {t}
                      </span>
                    ))}
                    {p.technologies.length > 3 && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-white/60 text-xs border border-white/20 cursor-help"
                        title={p.technologies.slice(3).join(", ")}
                      >
                        +{p.technologies.length - 3}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-white/40 text-xs italic">
                    Teknoloji belirtilmemiş
                  </span>
                )}
              </div>

              <p className={`text-xs mb-4 border-t border-white/10 pt-3 ${
                info.expired ? "text-rose-400" : info.daysLeft <= 3 ? "text-orange-400" : "text-white/50"
              }`}>
                📆 Bitiş: {formatDate(p.deadline)}
              </p>

              {/* Action Button */}
              {info.expired ? (
                <div className="w-full rounded-xl px-4 py-2.5 text-center text-sm font-medium bg-rose-600/20 text-rose-400 border border-rose-500/30">
                  ⛔ Başvuru süresi doldu
                </div>
              ) : (
                <>
                  {hasActiveApp && (
                    <div
                      className={`w-full rounded-xl px-4 py-2.5 text-center text-sm font-medium ${
                        app.status === "Approved"
                          ? "bg-emerald-600/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-amber-600/20 text-amber-300 border border-amber-400/30"
                      }`}
                    >
                      {app.status === "Approved" ? "✅ Onaylandı" : "⏳ Başvuruldu"}
                    </div>
                  )}
                  {wasRejected && (
                    <div className="w-full rounded-xl px-4 py-2.5 text-center text-sm font-medium bg-rose-600/20 text-rose-300 border border-rose-400/30">
                      ❌ Reddedildi
                    </div>
                  )}
                  {canApply && (
                    <button
                      onClick={() => apply(p.id)}
                      className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition-all px-4 py-2.5 font-medium text-sm shadow-lg shadow-emerald-500/20"
                    >
                      🚀 Başvur
                    </button>
                  )}
                  {!app && activeCount >= 3 && (
                    <div className="w-full rounded-xl px-4 py-2.5 text-center text-sm font-medium bg-white/5 text-white/40 border border-white/10">
                      Başvuru limitine ulaştınız
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {filteredProjects.length === 0 && (
        <div className="text-center py-16 text-white/40">
          <div className="text-5xl mb-3">📭</div>
          <p>Gösterilecek proje bulunamadı.</p>
        </div>
      )}
    </div>
  );
}
