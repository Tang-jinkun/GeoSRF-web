import { httpClient, authHeaders, buildUrl } from "./httpClient"

export const assetService = {
  listAssets: async (token?: string) => {
    const res = await httpClient.get("/api/assets", { headers: authHeaders(token) })
    return res.data
  },
  getAssetDetail: async (key: string, token?: string) => {
    const res = await httpClient.get(`/api/assets/detail`, {
      params: { key },
      headers: authHeaders(token)
    })
    return res.data
  },
  deleteAsset: async (key: string, token?: string) => {
    const res = await httpClient.delete(`/api/assets`, {
      params: { key },
      headers: authHeaders(token)
    })
    return res.data
  },
  initUpload: async (filename: string, contentType: string, token?: string, folderPath?: string) => {
    const res = await httpClient.post(
      "/api/assets/upload/init",
      { filename, contentType, folderPath: folderPath ?? "" },
      { headers: authHeaders(token) }
    )
    return res.data as { uploadId: string; key: string }
  },
  uploadChunk: async (
    uploadId: string,
    key: string,
    partNumber: number,
    chunk: Blob,
    token?: string,
    signal?: AbortSignal
  ) => {
    const formData = new FormData()
    formData.append("uploadId", uploadId)
    formData.append("key", key)
    formData.append("partNumber", partNumber.toString())
    formData.append("chunk", chunk)
    const res = await httpClient.post("/api/assets/upload/chunk", formData, {
      headers: authHeaders(token),
      signal
    })
    return res.data
  },
  completeUpload: async (
    uploadId: string,
    key: string,
    parts: { ETag: string; PartNumber: number }[],
    token?: string
  ) => {
    const res = await httpClient.post(
      "/api/assets/upload/complete",
      { uploadId, key, parts },
      { headers: authHeaders(token) }
    )
    return res.data
  },
  buildAssetUrl: (url: string) => buildUrl(url),
  downloadBlob: async (url: string) => {
    const res = await httpClient.get(buildUrl(url), { responseType: "blob" })
    return res.data as Blob
  },
  downloadArrayBuffer: async (url: string) => {
    const res = await httpClient.get(buildUrl(url), { responseType: "arraybuffer" })
    return res.data as ArrayBuffer
  },
  downloadText: async (url: string) => {
    const res = await httpClient.get(buildUrl(url), { responseType: "text" })
    return res.data as string
  },
  renameAsset: async (key: string, newName: string, token?: string) => {
    await httpClient.patch("/api/assets/rename", { key, newName }, { headers: authHeaders(token) })
  },
  moveAsset: async (key: string, folderPath: string, token?: string) => {
    await httpClient.patch("/api/assets/move", { key, folderPath }, { headers: authHeaders(token) })
  },
  listFolderPaths: async (token?: string): Promise<string[]> => {
    const res = await httpClient.get("/api/assets/folders", { headers: authHeaders(token) })
    return res.data as string[]
  },
  createFolder: async (folderPath: string, token?: string): Promise<void> => {
    await httpClient.post("/api/assets/folders", { folderPath }, { headers: authHeaders(token) })
  },
  renameFolder: async (folderPath: string, newName: string, token?: string): Promise<void> => {
    await httpClient.patch("/api/assets/folders/rename", { folderPath, newName }, { headers: authHeaders(token) })
  },
  deleteFolder: async (folderPath: string, token?: string): Promise<void> => {
    await httpClient.delete("/api/assets/folders", { params: { path: folderPath }, headers: authHeaders(token) })
  },
  moveFolder: async (folderPath: string, newParentPath: string, token?: string): Promise<void> => {
    await httpClient.patch("/api/assets/folders/move", { folderPath, newParentPath }, { headers: authHeaders(token) })
  },
}
