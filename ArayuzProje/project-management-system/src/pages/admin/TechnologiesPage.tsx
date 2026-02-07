import { useEffect, useState } from "react";
import { api } from "../../api/client";

type Technology = { id: number; name: string };

export default function TechnologiesPage() {
  const [techs, setTechs] = useState<Technology[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [msg, setMsg] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<Technology | null>(null);

  async function load() {
    setLoading(true);
    try {
      const r = await api.get<Technology[]>("/api/Technologies");
      setTechs(r.data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addTech(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setMsg("");
    try {
      const r = await api.post<Technology>("/api/Technologies", { name: newName.trim() });
      setTechs((prev) => [...prev, r.data]);
      setNewName("");
      setMsg("Teknoloji eklendi ✅");
    } catch (err: any) {
      setMsg(err.response?.data ?? "Ekleme sırasında hata oluştu.");
    }
  }

  async function deleteTech() {
    if (!deleteConfirm) return;
    setMsg("");
    try {
      await api.delete(`/api/Technologies/${deleteConfirm.id}`);
      setTechs((prev) => prev.filter((t) => t.id !== deleteConfirm.id));
      setDeleteConfirm(null);
      setMsg("Teknoloji silindi 🗑️");
    } catch (err: any) {
      setMsg(err.response?.data ?? "Silme sırasında hata oluştu.");
    }
  }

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
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent mb-2">
          💻 Teknolojiler
        </h1>
        <p className="text-white/50">
          Sistemdeki teknolojileri yönetin. Eklediğiniz teknolojiler proje ve
          öğrenci profillerinde seçilebilir olacaktır.
        </p>
      </div>

      {msg && (
        <div className="mb-6 rounded-xl bg-white/10 border border-white/20 text-white/90 px-4 py-3 text-sm">
          {msg}
        </div>
      )}

      {/* Add Form */}
      <form
        onSubmit={addTech}
        className="mb-8 flex gap-3 items-end"
      >
        <div className="flex-1">
          <label className="text-sm text-white/70 mb-1 block">
            Yeni Teknoloji Adı
          </label>
          <input
            className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all"
            placeholder="Örn: React, Python, Docker..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          className="rounded-xl px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 font-medium shadow-lg shadow-indigo-500/30 flex items-center gap-2 whitespace-nowrap"
        >
          ➕ Ekle
        </button>
      </form>

      {/* Technology List */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {techs.map((t) => (
          <div
            key={t.id}
            className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-400/20 flex items-center justify-center text-blue-300 font-bold text-sm">
                {t.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="text-white font-medium">{t.name}</span>
            </div>
            <button
              onClick={() => setDeleteConfirm(t)}
              className="opacity-0 group-hover:opacity-100 rounded-lg px-2 py-1 bg-rose-600/80 hover:bg-rose-500 border border-rose-400/30 transition-all text-xs"
              title="Sil"
            >
              🗑️
            </button>
          </div>
        ))}

        {techs.length === 0 && (
          <div className="col-span-full text-center py-12 text-white/40">
            <div className="text-5xl mb-3">📭</div>
            <p>Henüz teknoloji eklenmemiş.</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/20 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-rose-500/20 mb-4">
                <span className="text-4xl">🗑️</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Teknolojiyi Sil
              </h2>
              <p className="text-white/60">
                <span className="font-semibold text-white">
                  {deleteConfirm.name}
                </span>{" "}
                teknolojisini silmek istediğinize emin misiniz? Bu teknoloji tüm
                proje ve öğrenci profillerinden de kaldırılacaktır.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 rounded-xl px-5 py-3 bg-white/10 hover:bg-white/20 transition-all font-medium"
              >
                İptal
              </button>
              <button
                onClick={deleteTech}
                className="flex-1 rounded-xl px-5 py-3 bg-rose-600 hover:bg-rose-500 transition-all font-medium shadow-lg shadow-rose-500/30"
              >
                🗑️ Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
