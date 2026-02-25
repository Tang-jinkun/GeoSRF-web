/**
 * Shared types for the Skills Workbench module.
 *
 * Design follows Anthropic's "Skills" spec:
 * a Skill is a folder containing skills.md, assets/, references/, and scripts/.
 * Reference: https://www.anthropic.com/research/building-effective-agents
 */

// ─── File model ───────────────────────────────────────────────────────────────

export type SkillFileLanguage =
  | "markdown"
  | "python"
  | "javascript"
  | "typescript"
  | "shell"
  | "json"
  | "text"

export interface SkillFile {
  /** Stable unique id within the package */
  id: string
  /**
   * Path relative to the skill root, e.g.
   *   "skills.md"
   *   "scripts/runner.py"
   *   "references/paper.md"
   */
  path: string
  content: string
  language: SkillFileLanguage
}

// ─── Package model ────────────────────────────────────────────────────────────

export interface SkillPackage {
  id: string
  name: string
  description: string
  /** Flat list of all files; folder membership is inferred from path prefix */
  files: SkillFile[]
  createdAt: string
  updatedAt: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** The four canonical top-level folders in an Anthropic Skill package */
export const SKILL_FOLDERS = ["assets", "references", "scripts"] as const

export type SkillFolder = (typeof SKILL_FOLDERS)[number]

export const FOLDER_LABELS: Record<SkillFolder, string> = {
  assets: "Assets",
  references: "References",
  scripts: "Scripts",
}

/** Derive the language from a file path */
export function languageFromPath(path: string): SkillFileLanguage {
  const ext = path.split(".").pop()?.toLowerCase()
  switch (ext) {
    case "md":
    case "mdx":
      return "markdown"
    case "py":
      return "python"
    case "js":
      return "javascript"
    case "ts":
      return "typescript"
    case "sh":
    case "bash":
      return "shell"
    case "json":
      return "json"
    default:
      return "text"
  }
}

/** The default skills.md template for a new skill package */
export const DEFAULT_SKILLS_MD = `# Skill: Untitled Skill

## Purpose
Describe what this skill does and when the agent should invoke it.

## Instructions
1. Step one
2. Step two
3. Step three

## Notes
- Add any caveats or constraints here.
`

/** Build a brand-new SkillPackage scaffold */
export function createEmptyPackage(name: string): SkillPackage {
  const now = new Date().toISOString().slice(0, 10)
  return {
    id: `pkg-${Date.now()}`,
    name,
    description: "",
    files: [
      {
        id: `f-${Date.now()}-skills`,
        path: "skills.md",
        content: DEFAULT_SKILLS_MD.replace("Untitled Skill", name),
        language: "markdown",
      },
    ],
    createdAt: now,
    updatedAt: now,
  }
}
