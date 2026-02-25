import type { SkillPackage } from "@/components/skill/types"

export const skillService = {
  /** Fetch all skill packages from MinIO via Next.js API route */
  listSkills: async (): Promise<SkillPackage[]> => {
    const res = await fetch("/api/skills")
    if (!res.ok) throw new Error(`listSkills failed: ${res.status}`)
    return res.json() as Promise<SkillPackage[]>
  },

  /** Create or update a skill package (PUT /api/skills/{id}) */
  saveSkill: async (pkg: SkillPackage): Promise<void> => {
    const res = await fetch(`/api/skills/${pkg.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pkg),
    })
    if (!res.ok) throw new Error(`saveSkill failed: ${res.status}`)
  },

  /** Delete a skill package */
  deleteSkill: async (id: string): Promise<void> => {
    const res = await fetch(`/api/skills/${id}`, { method: "DELETE" })
    if (!res.ok) throw new Error(`deleteSkill failed: ${res.status}`)
  },
}
