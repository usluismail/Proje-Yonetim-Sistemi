import { useEffect, useState } from "react";
import { api } from "./api/client";

type Project = { id:number; name:string; description?:string; durationDays?:number };

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [msg, setMsg] = useState("");

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Giriş yapılıyor...");
    try {
      const r = await api.post("/api/Students/login", { email, password });
      localStorage.setItem("token", r.data.token);
      setMsg("Giriş başarılı. Projeler çekiliyor...");
      await loadProjects();
    } catch (err: any) {
      setMsg("Login hatası: " + (err.response?.data?.message ?? err.message));
    }
  }

  async function loadProjects() {
    try {
      const r = await api.get<Project[]>("/api/Projects");
      setProjects(r.data);
      setMsg("");
    } catch (err: any) {
      setMsg("Projeler hatası: " + (err.response?.status || "") + " " + (err.response?.data ?? err.message));
    }
  }

  // Sayfayı ilk açtığında localStorage'da token varsa direkt dene
  useEffect(() => {
    if (localStorage.getItem("token")) loadProjects();
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h1>API Bağlantı Testi</h1>
      {msg && <div style={{ color:"red", margin:"8px 0" }}>{msg}</div>}

      <form onSubmit={login} style={{ marginBottom: 16 }}>
        <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="şifre" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button type="submit">Giriş Yap</button>
      </form>

      <button onClick={loadProjects}>Projeleri Yenile</button>
 
      <ul>
        {projects.map(p => <li key={p.id}><b>{p.name}</b> — {p.durationDays ?? "-"} gün</li>)}
      </ul>
    </div>
  );
}
