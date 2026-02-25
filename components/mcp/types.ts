/**
 * Shared types for the MCP Workbench module.
 */

export type McpToolLanguage = "python" | "javascript" | "typescript" | "shell"

export interface McpTool {
  id: string
  name: string
  description: string
  language: McpToolLanguage
  /** Source code of the tool handler */
  code: string
  /** JSON Schema for the tool's input parameters */
  schema: string
  createdAt: string
  updatedAt: string
}

export const LANGUAGE_OPTIONS: { value: McpToolLanguage; label: string }[] = [
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "shell", label: "Shell" },
]

export const DEFAULT_CODE: Record<McpToolLanguage, string> = {
  python: `def handler(params: dict) -> dict:
    """
    MCP tool handler.
    Receives parsed params, returns a result dict.
    """
    return {"result": "ok"}
`,
  javascript: `/**
 * MCP tool handler.
 * @param {Object} params - Parsed tool parameters
 * @returns {Object} Result object
 */
async function handler(params) {
  return { result: "ok" };
}
`,
  typescript: `interface Params {
  [key: string]: unknown;
}

async function handler(params: Params): Promise<{ result: string }> {
  return { result: "ok" };
}
`,
  shell: `#!/bin/bash
# MCP tool handler
# Parameters are passed as environment variables

echo '{"result": "ok"}'
`,
}

export const DEFAULT_SCHEMA = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "input": {
      "type": "string",
      "description": "Input value"
    }
  },
  "required": ["input"]
}
`
