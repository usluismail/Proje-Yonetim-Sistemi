import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

type Project = { id:number; name:string; description?:string; durationDays?:number };
type MyApp = { id:number; projectId:number; projectName:string };

export default function StudentDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [apps, setApps] = useState<MyApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string>("");

  async function load() {
    setLoading(true);
    try {
      const [p, a] = await Promise.all([
        api.get<Project[]>("/api/Projects"),
        api.get<MyApp[]>("/api/Students/my-applications"),
      ]);
      setProjects(p.data);
      setApps(a.data ?? []);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const appliedIds = useMemo(()=> new Set(apps.map(x=>x.projectId)), [apps]);
  const appliedCount = apps.length;

  async function apply(projectId:number) {
    setMsg("");
    try {
      await api.post(`/api/Projects/${projectId}/apply`);
      setMsg("Başvuru alındı 🎉");
      await load();
    } catch (e:any) {
      setMsg(e.response?.data ?? "Başvuru sırasında hata oluştu");
    }
  }

  if (loading) return <div className="text-white/80">Yükleniyor…</div>;

  return (
    <div>
      <div className="flex items-end justify-between mb-4">
        <h1 className="text-3xl font-semibold">Öğrenci Paneli</h1>
        <div className="text-sm text-white/70">Başvurularım: <b>{appliedCount}/3</b></div>
      </div>

      {msg && <div className="mb-4 rounded-lg bg-emerald-500/15 text-emerald-300 px-4 py-2">{msg}</div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map(p => {
          const already = appliedIds.has(p.id);
          const disabled = already || appliedCount >= 3;
          return (
            <div key={p.id} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="text-lg font-medium">{p.name}</div>
              <div className="text-sm text-white/70 mt-2">{p.description || "Açıklama yok"}</div>
              <div className="text-xs text-white/50 mt-3">Süre: {p.durationDays ?? "-"} gün</div>
              <button
                disabled={disabled}
                onClick={()=>apply(p.id)}
                className="mt-4 w-full rounded-xl bg-emerald-600 disabled:opacity-50 hover:bg-emerald-500 active:bg-emerald-700 transition px-4 py-2">
                {already ? "Başvuruldu" : "Başvur"}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-8"> 
        
        <h2 className="text-xl font-semibold mb-2">Başvurularım</h2>
        <ul className="list-disc pl-6 text-white/80">
          {apps.map(a => <li key={a.id}>{a.projectName}</li>)}
        </ul>
      </div>
    </div>
  );
}
