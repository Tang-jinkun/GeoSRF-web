import { httpClient, authHeaders } from "./httpClient"
import type { Memory } from "@/lib/db"

export const memoryService = {
  listMemories: async (token?: string) => {
    const res = await httpClient.get("/api/memories", {
      headers: authHeaders(token)
    })
    return res.data as Memory[]
  },
  addMemory: async (
    payload: { content: string; type: Memory["type"] },
    token?: string
  ) => {
    const res = await httpClient.post("/api/memories", payload, {
      headers: authHeaders(token)
    })
    return res.data
  },
  deleteMemory: async (id: string, token?: string) => {
    const res = await httpClient.delete(`/api/memories/${id}`, {
      headers: authHeaders(token)
    })
    return res.data
  }
}
