import type { McpTool } from "@/components/mcp/types"

export const mcpService = {
  /** Fetch all MCP tools from MinIO via Next.js API route */
  listTools: async (): Promise<McpTool[]> => {
    const res = await fetch("/api/mcp")
    if (!res.ok) throw new Error(`listTools failed: ${res.status}`)
    return res.json() as Promise<McpTool[]>
  },

  /** Create or update an MCP tool (PUT /api/mcp/{id}) */
  saveTool: async (tool: McpTool): Promise<void> => {
    const res = await fetch(`/api/mcp/${tool.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tool),
    })
    if (!res.ok) throw new Error(`saveTool failed: ${res.status}`)
  },

  /** Delete an MCP tool */
  deleteTool: async (id: string): Promise<void> => {
    const res = await fetch(`/api/mcp/${id}`, { method: "DELETE" })
    if (!res.ok) throw new Error(`deleteTool failed: ${res.status}`)
  },
}
