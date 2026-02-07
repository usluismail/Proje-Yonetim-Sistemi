import { useEffect, useState } from "react";
import { api } from "../../api/client";

type MyApp = {
  id: number;
  projectId: number;
  projectName: string;
  projectDescription?: string;
  applicationDate?: string;
  status: "Pending" | "Approved" | "Rejected";
};

export default function MyApplicationsPage() {
  const [apps, setApps] = useState<MyApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [cancelConfirm, setCancelConfirm] = useState<MyApp | null>(null);

  async function load() {
    setLoading(true);
    try {
      const r = await api.get<MyApp[]>("/api/Students/my-applications");
      setApps(r.data ?? []);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function cancel(projectId: number) {
    setMsg("");
    try {
      await api.delete(`/api/Projects/${projectId}/apply`);
      setApps((prev) => prev.filter((a) => a.projectId !== projectId));
      setCancelConfirm(null);
      setMsg("Başvuru iptal edildi ✅");
    } catch (e: any) {
      setMsg(e?.response?.data ?? "Başvuru iptal edilirken hata oluştu.");
      setCancelConfirm(null);
    }
  }

  const formatDate = (iso?: string) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("tr-TR");
  };

  // Aktif başvuru sayısı (Pending + Approved)
  const activeCount = apps.filter(
    (a) => a.status === "Pending" || a.status === "Approved"
  ).length;

  if (loading)
    return (
      <div className="flex items-center justify-center py-20 text-white/60">
        <span className="animate-spin mr-2">⏳</span> Yükleniyor…
      </div>
    );

  return (
    <div className="min-h-screen">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            📄 Başvurularım
          </h1>
          <p className="text-white/50 mt-1 text-sm">
            Aktif başvuru: <b className="text-indigo-400">{activeCount}/3</b>
          </p>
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

      {msg && (
        <div className="mb-6 rounded-xl bg-white/10 border border-white/20 text-white/90 px-4 py-3 text-sm">
          {msg}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((a) => {
          const s = a.status ?? "Pending";
          const badgeCls =
            s === "Approved"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
              : s === "Rejected"
              ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
              : "bg-amber-500/20 text-amber-300 border border-amber-400/30";
          const sText =
            s === "Approved"
              ? "✅ Onaylandı"
              : s === "Rejected"
              ? "❌ Reddedildi"
              : "⏳ Beklemede";

          return (
            <div
              key={`${a.projectId}-${a.id}`}
              className="rounded-2xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="text-lg font-semibold text-white">
                  {a.projectName}
                </h3>
                <span className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap ${badgeCls}`}>
                  {sText}
                </span>
              </div>

              <p className="text-sm text-white/70 mb-4 min-h-[40px]">
                {a.projectDescription ?? "Açıklama yok"}
              </p>

              <div className="text-xs text-white/50 border-t border-white/10 pt-3 mb-4">
                📅 Başvuru: {formatDate(a.applicationDate)}
              </div>

              {/* Sadece Beklemede iken iptal edilebilsin */}
              {s === "Pending" && (
                <button
                  onClick={() => setCancelConfirm(a)}
                  className="w-full rounded-xl bg-rose-600/80 hover:bg-rose-500 border border-rose-400/30 transition-all px-4 py-2.5 font-medium text-sm"
                >
                  🚫 Başvuruyu İptal Et
                </button>
              )}
            </div>
          );
        })}

        {!apps.length && (
          <div className="col-span-full text-center py-16 text-white/40">
            <div className="text-5xl mb-3">📭</div>
            <p>Henüz başvurunuz bulunmuyor.</p>
          </div>
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      {cancelConfirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-rose-500/20 mb-4">
                <span className="text-4xl">🚫</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Başvuruyu İptal Et
              </h2>
              <p className="text-white/60">
                <span className="font-semibold text-white">
                  {cancelConfirm.projectName}
                </span>{" "}
                projesine yaptığınız başvuruyu iptal etmek istediğinize emin
                misiniz?
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setCancelConfirm(null)}
                className="flex-1 rounded-xl px-5 py-3 bg-white/10 hover:bg-white/20 transition-all font-medium"
              >
                Vazgeç
              </button>
              <button
                onClick={() => cancel(cancelConfirm.projectId)}
                className="flex-1 rounded-xl px-5 py-3 bg-rose-600 hover:bg-rose-500 transition-all font-medium shadow-lg shadow-rose-500/30"
              >
                🚫 Evet, İptal Et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
