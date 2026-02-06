// src/api/technologies.ts
import api from "./client";           // sende zaten var: src/api/client.ts
import type { Technology } from "../types";

export async function fetchTechnologies(): Promise<Technology[]> {
  const { data } = await api.get<Technology[]>("/api/Technologies");
  return data;
}
