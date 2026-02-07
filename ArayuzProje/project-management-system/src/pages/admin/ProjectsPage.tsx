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

type Application = {
  id: number;
  studentId: number;
  firstName: string;
  lastName: string;
  schoolNumber: string;
  email: string;
  status: "Pending" | "Approved" | "Rejected";
  applicationDate: string;
};

type StudentProfile = {
  id: number;
  firstName: string;
  lastName: string;
  schoolNumber: string;
  email: string;
  accountStatus: string;
  role: string;
  technologies: string[];
};

type TechOption = { id: number; name: string };

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const [allTechs, setAllTechs] = useState<TechOption[]>([]);
  const [editingTechIds, setEditingTechIds] = useState<number[]>([]);

  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [openDelete, setOpenDelete] = useState<null | Project>(null);
  const [openApps, setOpenApps] = useState<null | Project>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [appsError, setAppsError] = useState<string>("");

  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState<"all" | "active" | "soon" | "expired">("all");

  const appsTitle = useMemo(
    () => (openApps ? `Başvurular — ${openApps.name}` : ""),
    [openApps]
  );

  async function load() {
    setLoading(true);
    try {
      const r = await api.get<Project[]>("/api/Projects");
      setProjects(r.data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    api.get<TechOption[]>("/api/Technologies").then((r) => setAllTechs(r.data ?? []));
  }, []);

  function newProject() {
    setEditing({
      id: 0,
      name: "",
      description: "",
      deadline: "",
      technologies: [],
    });
    setEditingTechIds([]);
    setOpenForm(true);
  }

  function editProject(p: Project) {
    setEditing({
      ...p,
      deadline: p.deadline ? p.deadline.slice(0, 10) : "",
      technologies: p.technologies ?? [],
    });
    // Teknoloji isimlerinden ID'lere dönüştür
    const techIds = allTechs
      .filter((t) => (p.technologies ?? []).includes(t.name))
      .map((t) => t.id);
    setEditingTechIds(techIds);
    setOpenForm(true);
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setMsg("");
    const payload = {
      name: editing.name,
      description: editing.description,
      deadline: editing.deadline ? new Date(editing.deadline).toISOString() : null,
      technologyIds: editingTechIds,
    };

    if (editing.id === 0) {
      const r = await api.post<Project>("/api/Projects", payload);
      setProjects((prev) => [r.data, ...prev]);
      setMsg("Proje eklendi ✅");
    } else {
      await api.put(`/api/Projects/${editing.id}`, payload);
      await load();
      setMsg("Proje güncellendi ✅");
    }
    setOpenForm(false);
  }

  async function confirmDelete() {
    if (!openDelete) return;
    await api.delete(`/api/Projects/${openDelete.id}`);
    setProjects((prev) => prev.filter((p) => p.id !== openDelete.id));
    setOpenDelete(null);
    setMsg("Proje silindi 🗑️");
  }

  async function showApplications(p: Project) {
    setAppsError("");
    setOpenApps(p);
    try {
      const r = await api.get<Application[]>(`/api/Projects/${p.id}/applications`);
      setApps(r.data ?? []);
    } catch (e: any) {
      setAppsError(e.response?.data ?? "Başvurular yüklenemedi.");
      setApps([]);
    }
  }

  async function approveApplication(applicationId: number) {
    if (!openApps) return;
    setAppsError("");
    try {
      await api.put(`/api/Applications/${applicationId}/approve`);
      setApps((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: "Approved" } : a))
      );
    } catch (e: any) {
      setAppsError(e.response?.data ?? "Onaylama sırasında hata oluştu.");
    }
  }

  async function rejectApplication(applicationId: number) {
    if (!openApps) return;
    setAppsError("");
    try {
      await api.put(`/api/Applications/${applicationId}/reject`);
      setApps((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: "Rejected" } : a))
      );
    } catch (e: any) {
      setAppsError(e.response?.data ?? "Reddetme sırasında hata oluştu.");
    }
  }

  // filtreleme
  async function fetchStudentProfile(studentId: number) {
    setProfileLoading(true);
    try {
      const r = await api.get<StudentProfile>(`/api/Students/${studentId}`);
      setSelectedStudent(r.data);
    } catch {
      setAppsError("Profil bilgisi yüklenemedi.");
    } finally {
      setProfileLoading(false);
    }
  }

  const filteredProjects = useMemo(() => {
    const s = search.toLowerCase().trim();
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (to) to.setHours(23, 59, 59, 999);

    return projects.filter((p) => {
      const matchesSearch =
        !s ||
        p.name.toLowerCase().includes(s) ||
        (p.description ?? "").toLowerCase().includes(s) ||
        (p.technologies ?? []).some((t) => t.toLowerCase().includes(s));

      if (!from && !to && !matchesSearch) return false;
      if (!matchesSearch) return false;
      if (!from && !to) {
        // tarih filtresi
        if (deadlineFilter === "active") return !deadlineInfo(p.deadline).expired;
        if (deadlineFilter === "soon") { const i = deadlineInfo(p.deadline); return !i.expired && i.daysLeft <= 3; }
        if (deadlineFilter === "expired") return deadlineInfo(p.deadline).expired;
        return true;
      }
      if (!p.deadline) return false;
      const d = new Date(p.deadline);
      if (isNaN(d.getTime())) return false;
      const afterFrom = !from || d >= from;
      const beforeTo = !to || d <= to;
      return matchesSearch && afterFrom && beforeTo;
    });
  }, [projects, search, fromDate, toDate, deadlineFilter]);

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime()) || d.getFullYear() < 1900) return "-";
    return d.toLocaleDateString("tr-TR");
  };

  const isDeadlineSoon = (deadline?: string | null) => {
    if (!deadline) return false;
    const d = new Date(deadline);
    const now = new Date();
    const diff = d.getTime() - now.getTime();
    const days = diff / (1000 * 60 * 60 * 24);
    return days <= 7 && days >= 0;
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

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            📋 Projeler
          </h1>
          <div className="flex gap-3">
            <button
              onClick={load}
              className="group rounded-xl px-4 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 flex items-center gap-2 transition-all duration-200"
            >
              <span className="group-hover:rotate-180 transition-transform duration-500">
                🔄
              </span>
              Yenile
            </button>
            <button
              onClick={newProject}
              className="rounded-xl px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 font-medium shadow-lg shadow-indigo-500/30 flex items-center gap-2"
            >
              ➕ Yeni Proje
            </button>
          </div>
        </div>

        {/* 🔍 Arama ve Tarih Filtresi */}
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">🔍</span>
            <input
              placeholder="Proje, açıklama veya teknoloji ara..."
              className="w-full rounded-xl bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {([
              { key: "all" as const, label: "Tümü" },
              { key: "active" as const, label: "Aktif" },
              { key: "soon" as const, label: "⚠️ Yaklaşan" },
              { key: "expired" as const, label: "Süresi Dolan" },
            ]).map((f) => (
              <button
                key={f.key}
                onClick={() => setDeadlineFilter(f.key)}
                className={`rounded-xl px-3 py-2 text-sm border transition-all ${
                  deadlineFilter === f.key
                    ? "bg-indigo-600/30 border-indigo-400/50 text-indigo-300"
                    : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {/* Liste */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProjects.map((p) => {
          const info = deadlineInfo(p.deadline);
          return (
          <div
            key={p.id}
            className={`rounded-2xl border p-6 transition-all duration-300 ${
              info.expired
                ? "border-rose-500/30 bg-rose-500/5 opacity-75"
                : info.daysLeft === 0
                ? "border-red-500/50 bg-red-500/10 ring-2 ring-red-500/20"
                : info.daysLeft <= 3
                ? "border-orange-400/40 bg-orange-500/5"
                : "border-white/10 bg-white/5 hover:bg-white/10"
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-xl font-semibold text-white">{p.name}</h3>
              <div className="flex items-center gap-2">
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
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs border border-indigo-400/30 font-medium">
                    👥 {p.applicationCount} başvuru
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm text-white/70 mb-4 min-h-[60px]">
              {p.description || "📝 Açıklama bulunmuyor"}
            </p>

            {/* 💻 Teknolojiler */}
            <div className="flex flex-wrap gap-1 mb-4">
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
                      +{p.technologies.length - 3} daha
                    </span>
                  )}
                </>
              ) : (
                <span className="text-white/40 text-xs italic">Teknoloji belirtilmemiş</span>
              )}
            </div>

            <p className={`text-sm mb-5 border-t border-white/10 pt-3 ${
              info.expired ? "text-rose-400" : info.daysLeft <= 3 ? "text-orange-400" : "text-white/50"
            }`}>
              📆 Bitiş: <span>{formatDate(p.deadline)}</span>
            </p>

            <div className="flex gap-2">
              <button
                className="flex-1 rounded-xl px-3 py-2 bg-blue-600/80 hover:bg-blue-500 border border-blue-400/30 transition-all text-sm font-medium"
                onClick={() => showApplications(p)}
              >
                👥 Başvurular
              </button>
              <button
                className="rounded-xl px-3 py-2 bg-amber-600/80 hover:bg-amber-500 border border-amber-400/30 transition-all text-sm font-medium"
                onClick={() => editProject(p)}
              >
                ✏️
              </button>
              <button
                className="rounded-xl px-3 py-2 bg-rose-600/80 hover:bg-rose-500 border border-rose-400/30 transition-all text-sm font-medium"
                onClick={() => setOpenDelete(p)}
              >
                🗑️
              </button>
            </div>
          </div>
          );
        })}
      </div>

      {/* Form Modal */}
      {openForm && editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={saveProject}
            className="w-full max-w-lg rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                {editing.id ? "✏️ Projeyi Düzenle" : "➕ Yeni Proje"}
              </h2>
              <button
                type="button"
                onClick={() => setOpenForm(false)}
                className="text-white/50 hover:text-white"
              >
                ✕
              </button>
            </div>

            <label className="block mb-4">
              <span className="text-sm text-white/80 mb-2 block">📝 Proje Adı *</span>
              <input
                className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400"
                value={editing.name}
                onChange={(e) =>
                  setEditing((s) => (s ? { ...s, name: e.target.value } : s))
                }
                required
              />
            </label>

            <label className="block mb-4">
              <span className="text-sm text-white/80 mb-2 block">📄 Açıklama</span>
              <textarea
                className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400 resize-none"
                rows={4}
                value={editing.description ?? ""}
                onChange={(e) =>
                  setEditing((s) => (s ? { ...s, description: e.target.value } : s))
                }
              />
            </label>

            <label className="block mb-4">
              <span className="text-sm text-white/80 mb-2 block">📅 Bitiş Tarihi</span>
              <input
                type="date"
                className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400"
                value={editing.deadline ?? ""}
                onChange={(e) =>
                  setEditing((s) => (s ? { ...s, deadline: e.target.value } : s))
                }
              />
            </label>

            {/* 💻 Teknolojiler */}
            <div className="mb-6">
              <label className="text-sm font-medium text-white/80 mb-2 block">
                💻 Teknolojiler
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {editingTechIds.map((techId) => {
                  const tech = allTechs.find((t) => t.id === techId);
                  return tech ? (
                    <span
                      key={techId}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 text-xs border border-blue-400/30"
                    >
                      {tech.name}
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTechIds((prev) =>
                            prev.filter((id) => id !== techId)
                          )
                        }
                        className="text-white/50 hover:text-white ml-1"
                      >
                        ✕
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
              <select
                className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 text-white"
                value=""
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id && !editingTechIds.includes(id)) {
                    setEditingTechIds((prev) => [...prev, id]);
                  }
                }}
              >
                <option value="" className="bg-slate-900">
                  Teknoloji seçin...
                </option>
                {allTechs
                  .filter((t) => !editingTechIds.includes(t.id))
                  .map((t) => (
                    <option key={t.id} value={t.id} className="bg-slate-900">
                      {t.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpenForm(false)}
                className="rounded-xl px-5 py-2.5 bg-white/10 hover:bg-white/20"
              >
                İptal
              </button>
              <button
                type="submit"
                className="rounded-xl px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 font-medium"
              >
                💾 Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {openDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-rose-500/20 mb-4">
                <span className="text-4xl">🗑️</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Projeyi Sil</h2>
              <p className="text-white/60">
                <span className="font-semibold text-white">{openDelete.name}</span> projesini
                silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setOpenDelete(null)}
                className="flex-1 rounded-xl px-5 py-3 bg-white/10 hover:bg-white/20 transition-all font-medium"
              >
                İptal
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 rounded-xl px-5 py-3 bg-rose-600 hover:bg-rose-500 transition-all font-medium shadow-lg shadow-rose-500/30"
              >
                🗑️ Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Applications Modal */}
      {openApps && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 shadow-2xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                  👥 Başvuranlar
                </h2>
                <p className="text-sm text-white/50 mt-1">{openApps.name}</p>
              </div>
              <button
                onClick={() => { setOpenApps(null); setApps([]); setAppsError(""); }}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-white/50 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {appsError && (
                <div className="mb-4 rounded-xl bg-rose-600/20 border border-rose-500/30 text-rose-300 px-4 py-3 text-sm">
                  ⚠️ {appsError}
                </div>
              )}

              {apps.length === 0 && !appsError ? (
                <div className="text-center py-12">
                  <div className="text-5xl mb-4">📭</div>
                  <p className="text-white/50 text-lg">Bu projeye henüz başvuru yapılmamış.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {apps.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {/* Avatar */}
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                            {app.firstName?.[0]}{app.lastName?.[0]}
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <button
                              onClick={() => fetchStudentProfile(app.studentId)}
                              className="text-white font-medium hover:text-indigo-400 transition-colors text-left truncate block"
                              title="Profili görüntüle"
                            >
                              {app.firstName} {app.lastName}
                            </button>
                            <div className="flex items-center gap-3 text-xs text-white/50 mt-0.5">
                              <span>📧 {app.email}</span>
                              <span>🎓 {app.schoolNumber}</span>
                            </div>
                          </div>
                        </div>

                        {/* Status & Actions */}
                        <div className="flex items-center gap-2 ml-3 shrink-0">
                          {app.status === "Pending" && (
                            <>
                              <button
                                onClick={() => approveApplication(app.id)}
                                className="rounded-lg px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-500 border border-emerald-400/30 transition-all text-xs font-medium"
                                title="Kabul Et"
                              >
                                ✅ Kabul
                              </button>
                              <button
                                onClick={() => rejectApplication(app.id)}
                                className="rounded-lg px-3 py-1.5 bg-rose-600/80 hover:bg-rose-500 border border-rose-400/30 transition-all text-xs font-medium"
                                title="Reddet"
                              >
                                ❌ Red
                              </button>
                            </>
                          )}
                          {app.status === "Approved" && (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs border border-emerald-400/30 font-medium">
                              ✅ Kabul Edildi
                            </span>
                          )}
                          {app.status === "Rejected" && (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 text-xs border border-rose-400/30 font-medium">
                              ❌ Reddedildi
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Application Date */}
                      <div className="mt-2 text-xs text-white/40 pl-13">
                        📅 Başvuru: {app.applicationDate ? new Date(app.applicationDate).toLocaleDateString("tr-TR") : "-"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Student Profile Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl">
            {profileLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin text-4xl mb-4">⏳</div>
                <p className="text-white/50">Profil yükleniyor...</p>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                    👤 Öğrenci Profili
                  </h2>
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-white/50 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                {/* Avatar */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-indigo-500/30">
                    {selectedStudent.firstName?.[0]}{selectedStudent.lastName?.[0]}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {selectedStudent.firstName} {selectedStudent.lastName}
                    </h3>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium mt-1 ${
                      selectedStudent.accountStatus === "Approved"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                        : selectedStudent.accountStatus === "Rejected"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                        : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                    }`}>
                      {selectedStudent.accountStatus === "Approved" ? "✅ Onaylı" :
                       selectedStudent.accountStatus === "Rejected" ? "❌ Reddedildi" : "⏳ Beklemede"}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 p-3">
                    <span className="text-lg">📧</span>
                    <div>
                      <p className="text-xs text-white/50">Email</p>
                      <p className="text-white font-medium">{selectedStudent.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 p-3">
                    <span className="text-lg">🎓</span>
                    <div>
                      <p className="text-xs text-white/50">Okul Numarası</p>
                      <p className="text-white font-medium">{selectedStudent.schoolNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 p-3">
                    <span className="text-lg">👤</span>
                    <div>
                      <p className="text-xs text-white/50">Rol</p>
                      <p className="text-white font-medium">{selectedStudent.role}</p>
                    </div>
                  </div>
                </div>

                {/* Technologies */}
                <div>
                  <h4 className="text-sm font-medium text-white/70 mb-3 flex items-center gap-2">
                    <span>💻</span> Bildiği Teknolojiler
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.technologies && selectedStudent.technologies.length > 0 ? (
                      selectedStudent.technologies.map((tech, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center px-3 py-1 rounded-lg bg-blue-500/20 text-blue-300 text-sm border border-blue-400/30"
                        >
                          {tech}
                        </span>
                      ))
                    ) : (
                      <p className="text-white/40 italic text-sm">Teknoloji bilgisi yok</p>
                    )}
                  </div>
                </div>

                {/* Close Button */}
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="rounded-xl px-6 py-2.5 bg-white/10 hover:bg-white/20 transition-all font-medium"
                  >
                    Kapat
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
