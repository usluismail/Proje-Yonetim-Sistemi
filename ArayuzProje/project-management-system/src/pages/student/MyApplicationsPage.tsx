import { useEffect, useState } from "react";
import { api } from "../../api/client";

type MyApp = {
  id: number;             // applicationId olabilir; yoksa sadece projectId yeterli
  projectId: number;
  projectName: string;
  description?: string;
  durationDays?: number;
  status?: "Pending" | "Approved" | "Rejected"; // <-- varsa alalım
};

export default function MyApplicationsPage() {
  const [apps, setApps] = useState<MyApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    try {
      const r = await api.get<MyApp[]>("/api/Students/my-applications");
      setApps(r.data ?? []);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function cancel(projectId: number) {
    setMsg("");
    try {
      await api.delete(`/api/Projects/${projectId}/apply`);
      setApps(prev => prev.filter(a => a.projectId !== projectId));
      setMsg("Başvuru iptal edildi.");
    } catch (e: any) {
      setMsg(
        e?.response?.status
          ? "Bu projede iptal desteği yok (endpoint tanımlı değil)."
          : "Başvuru iptal edilirken hata oluştu."
      );
    }
  }

  if (loading) return <div>Yükleniyor…</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-semibold">Başvurularım</h1>
        <button onClick={load} className="rounded-xl px-3 py-2 bg-white/10 hover:bg-white/20">
          Yenile
        </button>
      </div>

      {msg && (
        <div className="mb-4 rounded-lg bg-white/10 px-4 py-2 text-white/90">
          {msg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map(a => {
          const s = a.status ?? "Pending";
          const badgeCls =
            s === "Approved"
              ? "bg-emerald-600/20 text-emerald-300"
              : s === "Rejected"
              ? "bg-rose-600/20 text-rose-300"
              : "bg-white/10 text-white/70";
          const sText =
            s === "Approved" ? "Onaylandı" : s === "Rejected" ? "Reddedildi" : "Beklemede";

          return (
            <div key={`${a.projectId}-${a.id ?? ""}`} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-medium">{a.projectName}</div>
                  <div className="text-sm text-white/70 mt-2">
                    {a.description ?? "Açıklama yok"}
                  </div>
                </div>
                <span className={`rounded px-2 py-1 text-xs ${badgeCls}`}>{sText}</span>
              </div>

              <div className="text-xs text-white/50 mt-3">
                Süre: {a.durationDays ?? "-"} gün
              </div>

              {/* Sadece Beklemede iken iptal edilebilsin */}
              {s === "Pending" && (
                <button
                  onClick={() => cancel(a.projectId)}
                  className="mt-4 w-full rounded-xl bg-rose-600 hover:bg-rose-700 transition px-4 py-2"
                >
                  Başvuruyu İptal Et
                </button>
              )}
            </div>
          );
        })}

        {!apps.length && <div className="text-white/60">Henüz başvurun yok.</div>}
      </div>
    </div>
  );
}
