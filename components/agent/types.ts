/**
 * Shared types for the Agent Playground module.
 */

export type AgentStatus = "active" | "idle" | "error"

export interface Agent {
  id: string
  name: string
  /** Human-readable type label, e.g. "Classification Agent" */
  type: string
  status: AgentStatus
  description: string
  /** System prompt for the LLM */
  prompt: string
  /** IDs of attached SkillPackages */
  skillIds: string[]
  /** IDs of attached KnowledgeBases */
  knowledgeBaseIds: string[]
  /** IDs of attached McpTools */
  mcpToolIds: string[]
  createdAt: string
  updatedAt: string
}

export const AGENT_STATUS_OPTIONS: AgentStatus[] = ["active", "idle", "error"]
