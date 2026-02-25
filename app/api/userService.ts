import { httpClient, authHeaders } from "./httpClient"
import type { Memory } from "@/lib/db"

export const userService = {
  changePassword: async (
    payload: { currentPassword: string; newPassword: string; confirmPassword: string },
    token?: string
  ) => {
    const res = await httpClient.post("/api/user/password", payload, {
      headers: authHeaders(token)
    })
    return res.data
  }
}
