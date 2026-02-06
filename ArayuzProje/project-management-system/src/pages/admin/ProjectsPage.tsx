import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

type Project = {
  id: number;
  name: string;
  description?: string;
  deadline?: string | null;
  technologies?: string[]; // 💻 Teknolojiler eklendi
};

type Application = {
  id: number;
  studentId: number;
  studentName?: string;
  email?: string;
  status?: "Pending" | "Approved" | "Rejected";
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [openDelete, setOpenDelete] = useState<null | Project>(null);
  const [openApps, setOpenApps] = useState<null | Project>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [appsError, setAppsError] = useState<string>("");

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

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
  }, []);

  function newProject() {
    setEditing({
      id: 0,
      name: "",
      description: "",
      deadline: "",
      technologies: [],
    });
    setOpenForm(true);
  }

  function editProject(p: Project) {
    setEditing({
      ...p,
      deadline: p.deadline ? p.deadline.slice(0, 10) : "",
      technologies: p.technologies ?? [],
    });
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
      technologies: editing.technologies ?? [],
    };

    if (editing.id === 0) {
      const r = await api.post<Project>("/api/Projects", payload);
      setProjects((prev) => [r.data, ...prev]);
      setMsg("Proje eklendi ✅");
    } else {
      await api.put(`/api/Projects/${editing.id}`, payload);
      setProjects((prev) =>
        prev.map((p) => (p.id === editing.id ? { ...editing } : p))
      );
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
      await api.put(`/api/Projects/${openApps.id}/applications/${applicationId}/approve`);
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
      await api.put(`/api/Projects/${openApps.id}/applications/${applicationId}/reject`);
      setApps((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: "Rejected" } : a))
      );
    } catch (e: any) {
      setAppsError(e.response?.data ?? "Reddetme sırasında hata oluştu.");
    }
  }

  // filtreleme
  const filteredProjects = useMemo(() => {
    const s = search.toLowerCase().trim();
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (to) to.setHours(23, 59, 59, 999);

    return projects.filter((p) => {
      const matchesSearch =
        !s ||
        p.name.toLowerCase().includes(s) ||
        (p.description ?? "").toLowerCase().includes(s);

      if (!from && !to) return matchesSearch;
      if (!p.deadline) return false;
      const d = new Date(p.deadline);
      if (isNaN(d.getTime())) return false;
      const afterFrom = !from || d >= from;
      const beforeTo = !to || d <= to;
      return matchesSearch && afterFrom && beforeTo;
    });
  }, [projects, search, fromDate, toDate]);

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
      </div>

      {/* Liste */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProjects.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-xl font-semibold text-white">{p.name}</h3>
              {isDeadlineSoon(p.deadline) && <span className="animate-pulse">⚠️</span>}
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

            <p className="text-sm text-white/50 mb-5 border-t border-white/10 pt-3">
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
        ))}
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
              <div className="flex flex-wrap gap-2 mb-2">
                {editing.technologies?.map((tech, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs border border-blue-400/30"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() =>
                        setEditing((s) =>
                          s
                            ? {
                                ...s,
                                technologies: s.technologies?.filter((_, idx) => idx !== i),
                              }
                            : s
                        )
                      }
                      className="text-white/50 hover:text-white"
                    >
                      ❌
                    </button>
                  </span>
                ))}
              </div>

              <input
                type="text"
                placeholder="Yeni teknoloji ekle (Enter ile)"
                className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.currentTarget.value.trim()) {
                    e.preventDefault();
                    const value = e.currentTarget.value.trim();
                    setEditing((s) =>
                      s
                        ? {
                            ...s,
                            technologies: [...(s.technologies ?? []), value],
                          }
                        : s
                    );
                    e.currentTarget.value = "";
                  }
                }}
              />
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
    </div>
  );
}
