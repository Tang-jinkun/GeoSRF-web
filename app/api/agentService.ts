import type { Agent } from "@/components/agent/types"

export const agentService = {
  /** Fetch all agents from MinIO via Next.js API route */
  listAgents: async (): Promise<Agent[]> => {
    const res = await fetch("/api/agents")
    if (!res.ok) throw new Error(`listAgents failed: ${res.status}`)
    return res.json() as Promise<Agent[]>
  },

  /** Fetch a single agent by id */
  getAgent: async (id: string): Promise<Agent> => {
    const res = await fetch(`/api/agents/${id}`)
    if (!res.ok) throw new Error(`getAgent failed: ${res.status}`)
    return res.json() as Promise<Agent>
  },

  /** Create or update an agent (PUT /api/agents/{id}) */
  saveAgent: async (agent: Agent): Promise<void> => {
    const res = await fetch(`/api/agents/${agent.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(agent),
    })
    if (!res.ok) throw new Error(`saveAgent failed: ${res.status}`)
  },

  /** Delete an agent */
  deleteAgent: async (id: string): Promise<void> => {
    const res = await fetch(`/api/agents/${id}`, { method: "DELETE" })
    if (!res.ok) throw new Error(`deleteAgent failed: ${res.status}`)
  },
}
