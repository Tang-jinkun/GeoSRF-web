import { httpClient } from "./httpClient"

export const authService = {
  login: async (payload: { email: string; password: string }) => {
    const res = await httpClient.post("/api/auth/login", payload)
    return res.data as { token: string; user: { id: string; name: string; email: string } }
  },
  register: async (payload: { name: string; email: string; password: string }) => {
    const res = await httpClient.post("/api/auth/register", payload)
    return res.data
  }
}
