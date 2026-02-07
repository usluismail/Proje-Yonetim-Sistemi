import { useEffect, useState } from "react";
import { api } from "../../api/client";

type TechOption = { id: number; name: string };

type Profile = {
  id: number;
  firstName: string;
  lastName: string;
  schoolNumber: string;
  email: string;
  accountStatus: string;
  role: string;
  technologies: TechOption[];
};

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allTechs, setAllTechs] = useState<TechOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [selectedTechId, setSelectedTechId] = useState<number | "">("");

  async function loadProfile() {
    setLoading(true);
    try {
      const [profileRes, techsRes] = await Promise.all([
        api.get<Profile>("/api/Students/profile"),
        api.get<TechOption[]>("/api/Technologies"),
      ]);
      setProfile(profileRes.data);
      setAllTechs(techsRes.data ?? []);
    } catch {
      setMsg("Profil yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function addTechnology() {
    if (!selectedTechId || !profile) return;
    setMsg("");
    try {
      await api.post("/api/Students/my-technologies", {
        technologyId: selectedTechId,
      });
      // Profili tekrar yükle
      const r = await api.get<Profile>("/api/Students/profile");
      setProfile(r.data);
      setSelectedTechId("");
      setMsg("Teknoloji eklendi ✅");
    } catch (err: any) {
      setMsg(err.response?.data ?? "Teknoloji eklenirken hata oluştu.");
    }
  }

  async function removeTechnology(techId: number) {
    if (!profile) return;
    setMsg("");
    try {
      await api.delete(`/api/Students/my-technologies/${techId}`);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              technologies: prev.technologies.filter((t) => t.id !== techId),
            }
          : prev
      );
      setMsg("Teknoloji kaldırıldı 🗑️");
    } catch (err: any) {
      setMsg(err.response?.data ?? "Teknoloji kaldırılırken hata oluştu.");
    }
  }

  if (loading)
    return (
      <div className="flex items-center justify-center py-20 text-white/60">
        <span className="animate-spin mr-2">⏳</span> Yükleniyor…
      </div>
    );

  if (!profile)
    return <div className="text-white/60 text-center py-20">Profil bulunamadı.</div>;

  const myTechIds = new Set(profile.technologies.map((t) => t.id));
  const availableTechs = allTechs.filter((t) => !myTechIds.has(t.id));

  return (
    <div className="min-h-screen max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          👤 Profilim
        </h1>
      </div>

      {msg && (
        <div className="mb-6 rounded-xl bg-white/10 border border-white/20 text-white/90 px-4 py-3 text-sm">
          {msg}
        </div>
      )}

      {/* Profile Card */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8 mb-8">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-3xl shadow-lg shadow-indigo-500/30">
            {profile.firstName?.[0]}
            {profile.lastName?.[0]}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {profile.firstName} {profile.lastName}
            </h2>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium mt-2 ${
                profile.accountStatus === "Approved"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                  : profile.accountStatus === "Rejected"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
              }`}
            >
              {profile.accountStatus === "Approved"
                ? "✅ Onaylı Hesap"
                : profile.accountStatus === "Rejected"
                ? "❌ Reddedildi"
                : "⏳ Onay Bekliyor"}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <div className="flex items-center gap-3">
              <span className="text-xl">📧</span>
              <div>
                <p className="text-xs text-white/50">Email</p>
                <p className="text-white font-medium">{profile.email}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <div className="flex items-center gap-3">
              <span className="text-xl">🎓</span>
              <div>
                <p className="text-xs text-white/50">Okul Numarası</p>
                <p className="text-white font-medium">{profile.schoolNumber}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Technologies Section */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <span>💻</span> Bildiğim Teknolojiler
        </h3>

        {/* Current Technologies */}
        <div className="flex flex-wrap gap-2 mb-6">
          {profile.technologies.length > 0 ? (
            profile.technologies.map((tech) => (
              <span
                key={tech.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 text-sm border border-blue-400/30 group"
              >
                {tech.name}
                <button
                  onClick={() => removeTechnology(tech.id)}
                  className="opacity-70 hover:opacity-100 text-rose-400 hover:text-rose-300 transition-all"
                  title="Kaldır"
                >
                  ✕
                </button>
              </span>
            ))
          ) : (
            <p className="text-white/40 italic text-sm">
              Henüz teknoloji eklenmemiş.
            </p>
          )}
        </div>

        {/* Add Technology */}
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-sm text-white/70 mb-1 block">
              Teknoloji Ekle
            </label>
            <select
              className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all text-white"
              value={selectedTechId}
              onChange={(e) =>
                setSelectedTechId(e.target.value ? Number(e.target.value) : "")
              }
            >
              <option value="" className="bg-slate-900">
                Teknoloji seçin...
              </option>
              {availableTechs.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={addTechnology}
            disabled={!selectedTechId}
            className="rounded-xl px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-lg shadow-indigo-500/30 whitespace-nowrap"
          >
            ➕ Ekle
          </button>
        </div>

        {availableTechs.length === 0 && allTechs.length > 0 && (
          <p className="mt-3 text-xs text-white/40">
            Tüm teknolojileri zaten eklediniz 🎉
          </p>
        )}
      </div>
    </div>
  );
}
