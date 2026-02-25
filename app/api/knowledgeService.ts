import { httpClient, authHeaders, buildUrl } from "./httpClient"

export const knowledgeService = {
  listKnowledgeBases: async (token?: string) => {
    const res = await httpClient.get("/api/knowledge-bases", {
      headers: authHeaders(token)
    })
    return res.data
  },
  createKnowledgeBase: async (
    payload: { name: string; description: string },
    token?: string
  ) => {
    const res = await httpClient.post("/api/knowledge-bases", payload, {
      headers: authHeaders(token)
    })
    return res.data
  },
  getKnowledgeBase: async (id: string, token?: string) => {
    const res = await httpClient.get(`/api/knowledge-bases/${id}`, {
      headers: authHeaders(token)
    })
    return res.data
  },
  updateKnowledgeBase: async (id: string, payload: any, token?: string) => {
    const res = await httpClient.put(`/api/knowledge-bases/${id}`, payload, {
      headers: authHeaders(token)
    })
    return res.data
  },
  listDocuments: async (id: string, token?: string) => {
    const res = await httpClient.get(`/api/knowledge-bases/${id}/documents`, {
      headers: authHeaders(token)
    })
    return res.data
  },
  uploadDocument: async (id: string, file: File, token?: string) => {
    const formData = new FormData()
    formData.append("file", file)
    const res = await httpClient.post(`/api/knowledge-bases/${id}/documents`, formData, {
      headers: authHeaders(token)
    })
    return res.data
  },
  deleteDocument: async (docId: string, token?: string) => {
    const res = await httpClient.delete(`/api/knowledge-bases/documents/${docId}`, {
      headers: authHeaders(token)
    })
    return res.data
  },
  fetchChunks: async (
    docId: string,
    params: { page: number; size: number; query?: string },
    token?: string
  ) => {
    const res = await httpClient.get(`/api/knowledge-bases/documents/${docId}/chunks`, {
      params,
      headers: authHeaders(token)
    })
    return res.data
  },
  ragDebug: async (
    payload: {
      query: string
      kbId: string
      retrievalStrategy: string
      topK: number
      scoreThreshold: number
      rerankEnabled: boolean
      rerankModel?: string
    },
    token?: string
  ) => {
    const res = await httpClient.post("/api/rag/debug", payload, {
      headers: authHeaders(token)
    })
    return res.data
  },
  streamDocumentsUrl: (id: string) =>
    buildUrl(`/api/knowledge-bases/${id}/documents/stream`)
}
