import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useNavigate, Link } from "react-router-dom";

type TechOption = { id: number; name: string };

type Form = {
  firstName: string;
  lastName: string;
  schoolNumber: string;
  email: string;
  password: string;
};

export default function RegisterPage() {
  const [f, setF] = useState<Form>({
    firstName: "",
    lastName: "",
    schoolNumber: "",
    email: "",
    password: "",
  });
  const [allTechs, setAllTechs] = useState<TechOption[]>([]);
  const [selectedTechIds, setSelectedTechIds] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    api.get<TechOption[]>("/api/Technologies").then((r) => setAllTechs(r.data ?? []));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    try {
      const payload = {
        firstName: f.firstName.trim(),
        lastName: f.lastName.trim(),
        schoolNumber: f.schoolNumber.trim(),
        email: f.email.trim(),
        password: f.password,
        technologyIds: selectedTechIds,
      };

      await api.post("/api/Students/register", payload);

      setMsg("Kayıt alındı. Admin onayından sonra giriş yapabilirsiniz.");
      setTimeout(() => nav("/login"), 1200);
    } catch (err: any) {
      setMsg(err?.response?.data ?? "Kayıt sırasında bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  const availableTechs = allTechs.filter((t) => !selectedTechIds.includes(t.id));


  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-950 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-2xl font-semibold mb-4">Hesap Oluştur</h1>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-white/70">Ad</label>
              <input className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
                     value={f.firstName}
                     onChange={e => setF({ ...f, firstName: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm text-white/70">Soyad</label>
              <input className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
                     value={f.lastName}
                     onChange={e => setF({ ...f, lastName: e.target.value })} required />
            </div>
          </div>

          <div>
            <label className="text-sm text-white/70">Okul No</label>
            <input className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
                   value={f.schoolNumber}
                   onChange={e => setF({ ...f, schoolNumber: e.target.value })} required />
          </div>

          <div>
            <label className="text-sm text-white/70">Email</label>
            <input type="email" className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
                   value={f.email}
                   onChange={e => setF({ ...f, email: e.target.value })} required />
          </div>

          <div>
            <label className="text-sm text-white/70">Şifre</label>
            <input type="password" className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
                   value={f.password}
                   onChange={e => setF({ ...f, password: e.target.value })} required />
          </div>

          <div>
            <label className="text-sm text-white/70">Bildiği Teknolojiler</label>
            <div className="flex flex-wrap gap-1.5 mt-1 mb-2 min-h-[28px]">
              {selectedTechIds.map((techId) => {
                const tech = allTechs.find((t) => t.id === techId);
                return tech ? (
                  <span
                    key={techId}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-xs border border-blue-400/30"
                  >
                    {tech.name}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTechIds((prev) =>
                          prev.filter((id) => id !== techId)
                        )
                      }
                      className="text-white/50 hover:text-white"
                    >
                      ✕
                    </button>
                  </span>
                ) : null;
              })}
            </div>
            <select
              className="w-full rounded-lg bg-white/10 px-3 py-2 outline-none text-white text-sm"
              value=""
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id && !selectedTechIds.includes(id)) {
                  setSelectedTechIds((prev) => [...prev, id]);
                }
              }}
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
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 transition"
          >
            {loading ? "Gönderiliyor..." : "Kaydı Oluştur"}
          </button>
        </form>

        {msg && <div className="mt-3 text-sm text-white/80">{msg}</div>}

        <div className="mt-4 text-sm text-white/60">
          Zaten hesabın var mı?{" "}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300">Giriş yap</Link>
        </div>
      </div>
    </div>
  );
}
