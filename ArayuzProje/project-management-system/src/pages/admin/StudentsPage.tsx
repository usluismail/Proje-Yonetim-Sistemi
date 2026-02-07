import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

type RawStudent = {
  id: number;
  firstName?: string;
  lastName?: string;
  email: string;
  schoolNumber?: string;
  technologies?: string[];
  accountStatus?: number | string;
  status?: number | string;
  accountState?: number | string;
};

type Student = RawStudent & {
  _status: "Pending" | "Approved" | "Rejected";
};

function normalizeStatus(v: unknown): "Pending" | "Approved" | "Rejected" {
  if (v === "Approved" || v === "Rejected" || v === "Pending") return v;
  if (typeof v === "number") return v === 1 ? "Approved" : v === 2 ? "Rejected" : "Pending";
  return "Pending";
}

export default function StudentsPage() {
  const [rows, setRows] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // 🔍 filtre state’leri
  const [search, setSearch] = useState("");
  const [techFilter, setTechFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "Approved" | "Rejected" | "Pending">("all");
  // 📄 Sayfalama
  const PAGE_SIZE = 20;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  async function load() {
    setLoading(true);
    try {
      const r = await api.get<RawStudent[]>("/api/Students/all");
      const list = (r.data ?? []).map((s) => {
        const raw = s.accountStatus ?? s.status ?? s.accountState;
        return { ...s, _status: normalizeStatus(raw) } as Student;
      });
      setRows(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function approve(id: number) {
    await api.put(`/api/Students/${id}/approve`);
    setRows((prev) =>
      prev.map((s) => (s.id === id ? { ...s, _status: "Approved" } : s))
    );
  }

  async function reject(id: number) {
    await api.put(`/api/Students/${id}/reject`);
    setRows((prev) =>
      prev.map((s) => (s.id === id ? { ...s, _status: "Rejected" } : s))
    );
  }

  // 🔍 filtrelenmiş liste
  const filteredRows = useMemo(() => {
    const sLower = search.toLowerCase();
    const tLower = techFilter.toLowerCase();

    return rows.filter((s) => {
      const fullName = `${s.firstName ?? ""} ${s.lastName ?? ""}`.toLowerCase();
      const matchSearch =
        !sLower ||
        fullName.includes(sLower) ||
        (s.email ?? "").toLowerCase().includes(sLower) ||
        (s.schoolNumber ?? "").toLowerCase().includes(sLower);

      const matchTech =
        !tLower || (s.technologies ?? []).some(t => t.toLowerCase().includes(tLower));

      const matchStatus =
        statusFilter === "all" || s._status === statusFilter;

      return matchSearch && matchTech && matchStatus;
    });
  }, [rows, search, techFilter, statusFilter]);

  // Sayfa sıfırlama: filtre değişince görünen sayı sıfırlanır
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, techFilter, statusFilter]);

  const visibleRows = useMemo(() => filteredRows.slice(0, visibleCount), [filteredRows, visibleCount]);
  const hasMore = visibleCount < filteredRows.length;

  const badge = (s: Student["_status"]) => {
    const config = {
      Approved: {
        bg: "bg-emerald-500/20",
        text: "text-emerald-300",
        border: "border-emerald-400/30",
        icon: "✅",
        label: "Onaylandı"
      },
      Rejected: {
        bg: "bg-rose-500/20",
        text: "text-rose-300",
        border: "border-rose-400/30",
        icon: "❌",
        label: "Reddedildi"
      },
      Pending: {
        bg: "bg-amber-500/20",
        text: "text-amber-300",
        border: "border-amber-400/30",
        icon: "⏳",
        label: "Beklemede"
      }
    };
    
    const style = config[s];
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border ${style.bg} ${style.text} ${style.border}`}>
        <span>{style.icon}</span>
        <span>{style.label}</span>
      </span>
    );
  };

  return (
    <div className="min-h-screen">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-400 to-green-400 bg-clip-text text-transparent">
              👥 Öğrenciler
            </h1>
            <p className="text-white/60 mt-2">Tüm öğrenci başvurularını yönetin</p>
          </div>
          <button 
            onClick={load} 
            className="group rounded-xl px-4 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-200 flex items-center gap-2"
          >
            <span className="group-hover:rotate-180 transition-transform duration-500">🔄</span>
            <span>Yenile</span>
          </button>
        </div>

        {/* 🔍 Filtre Bar */}
        <div className="grid gap-3 sm:grid-cols-3 bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">🔍</span>
            <input
              placeholder="İsim, Email veya Okul No ara..."
              className="w-full rounded-xl bg-white/10 border border-white/10 pl-10 pr-4 py-2.5 outline-none focus:border-emerald-400 focus:bg-white/15 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">💻</span>
            <input
              placeholder="Teknoloji ara (örn: React, Python)"
              className="w-full rounded-xl bg-white/10 border border-white/10 pl-10 pr-4 py-2.5 outline-none focus:border-emerald-400 focus:bg-white/15 transition-all"
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">📊</span>
            <select
              className="w-full rounded-xl bg-white/10 border border-white/10 pl-10 pr-4 py-2.5 outline-none focus:border-emerald-400 focus:bg-white/15 transition-all appearance-none cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="all">Durum: Tümü</option>
              <option value="Pending">⏳ Beklemede</option>
              <option value="Approved">✅ Onaylandı</option>
              <option value="Rejected">❌ Reddedildi</option>
            </select>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white/5 border border-white/10 p-4 flex items-center gap-3">
            <div className="text-2xl">👥</div>
            <div>
              <div className="text-sm text-white/60">Toplam Öğrenci</div>
              <div className="text-xl font-bold text-white">{rows.length}</div>
            </div>
          </div>
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 flex items-center gap-3">
            <div className="text-2xl">⏳</div>
            <div>
              <div className="text-sm text-amber-300/80">Bekleyen</div>
              <div className="text-xl font-bold text-amber-300">
                {rows.filter(s => s._status === "Pending").length}
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 flex items-center gap-3">
            <div className="text-2xl">✅</div>
            <div>
              <div className="text-sm text-emerald-300/80">Onaylı</div>
              <div className="text-xl font-bold text-emerald-300">
                {rows.filter(s => s._status === "Approved").length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-emerald-500 border-r-transparent"></div>
            <p className="mt-4 text-white/60">Öğrenciler yükleniyor…</p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="text-left text-sm font-semibold text-white/80 bg-white/10 border-b border-white/10">
                <tr>
                  <th className="px-5 py-4">👤 Ad Soyad</th>
                  <th className="px-5 py-4">📧 Email</th>
                  <th className="px-5 py-4">🎓 Okul No</th>
                  <th className="px-5 py-4">💻 Teknolojiler</th>
                  <th className="px-5 py-4">📊 Durum</th>
                  <th className="px-5 py-4">⚙️ İşlemler</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {visibleRows.map((s) => (
                  <tr key={s.id} className="border-t border-white/10 hover:bg-white/5 transition-colors">
                    <td className="px-5 py-4 text-white font-medium">
                      {(s.firstName || "-") + " " + (s.lastName || "")}
                    </td>
                    <td className="px-5 py-4 text-white/70">{s.email}</td>
                    <td className="px-5 py-4 text-white/70">{s.schoolNumber ?? "-"}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {(s.technologies && s.technologies.length > 0)
                          ? (() => {
                              const visible = s.technologies.slice(0, 3);
                              const hidden = s.technologies.slice(3);
                              return (
                                <>
                                  {visible.map((tech, i) => (
                                    <span
                                      key={i}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs border border-blue-400/30"
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                  {hidden.length > 0 && (
                                    <span
                                      title={hidden.join(", ")}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-white/60 text-xs border border-white/20 cursor-help"
                                    >
                                      +{hidden.length} daha
                                    </span>
                                  )}
                                </>
                              );
                            })()
                          : <span className="text-white/40 text-xs italic">-</span>}
                      </div>
                    </td>
                    <td className="px-5 py-4">{badge(s._status)}</td>
                    <td className="px-5 py-4">
                      {s._status === "Pending" ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => approve(s.id)}
                            className="rounded-lg bg-emerald-600/80 hover:bg-emerald-500 border border-emerald-400/30 px-3 py-1.5 text-xs font-medium transition-all duration-200 flex items-center gap-1"
                          >
                            ✅ Onayla
                          </button>
                          <button
                            onClick={() => reject(s.id)}
                            className="rounded-lg bg-rose-600/80 hover:bg-rose-500 border border-rose-400/30 px-3 py-1.5 text-xs font-medium transition-all duration-200 flex items-center gap-1"
                          >
                            ❌ Reddet
                          </button>
                        </div>
                      ) : (
                        <div className="text-center text-white/20 text-xs italic">—</div>
                      )}
                    </td>
                  </tr>
                ))}

                {!visibleRows.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <div className="text-6xl mb-4">🔍</div>
                      <p className="text-xl text-white/60">Öğrenci bulunamadı</p>
                      <p className="text-sm text-white/40 mt-2">Filtrelerinizi değiştirmeyi deneyin</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredRows.length > 0 && (
            <div className="border-t border-white/10 px-5 py-4 flex flex-col items-center gap-3">
              <div className="flex items-center justify-between w-full text-sm text-white/60">
                <div>
                  Gösterilen: <span className="font-semibold text-white">{visibleRows.length}</span> / {filteredRows.length} öğrenci
                </div>
                <div className="text-xs">
                  {rows.length !== filteredRows.length && (
                    <span className="text-amber-400">
                      {rows.length} öğrenciden {filteredRows.length} tanesi filtrelendi
                    </span>
                  )}
                </div>
              </div>
              {hasMore && (
                <button
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="rounded-xl px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 font-medium shadow-lg shadow-indigo-500/30 flex items-center gap-2"
                >
                  📋 Daha Fazla Göster ({filteredRows.length - visibleCount} kaldı)
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
