"use client"

import * as React from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { SkillDashboard } from "@/components/skill/skill-dashboard"
import { SkillPackageList } from "@/components/skill/skill-list-panel"
import { SkillFileTree } from "@/components/skill/skill-file-tree"
import { SkillFileEditor } from "@/components/skill/skill-file-editor"
import { NewSkillDialog } from "@/components/skill/new-skill-dialog"
import { AddFileDialog } from "@/components/skill/add-file-dialog"
import { DeleteConfirmDialog } from "@/components/skill/delete-confirm-dialog"
import type { SkillPackage, SkillFile } from "@/components/skill/types"
import { createEmptyPackage, languageFromPath } from "@/components/skill/types"
import { skillService } from "@/app/api/skillService"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

// ── Seed data ─────────────────────────────────────────────────────────────────────
const INITIAL_PACKAGES: SkillPackage[] = [
  {
    id: "pkg-1",
    name: "land-cover-analysis",
    description: "Automated land cover classification from multi-spectral imagery.",
    files: [
      {
        id: "f1-skills",
        path: "skills.md",
        language: "markdown",
        content: `# Skill: Land Cover Analysis

## Purpose
Classify land cover types from multi-spectral satellite imagery (e.g. Sentinel-2, Landsat).
Invoke this skill when the user asks about land use, vegetation, urban extent, or water bodies.

## Instructions
1. Load the imagery specified in the task context.
2. Apply the band combination appropriate for the target class (NDVI for vegetation, NDWI for water, etc.).
3. Run the classification model defined in \`scripts/classify.py\`.
4. Output a GeoTIFF with class labels and a summary table.

## Notes
- Default CRS: EPSG:4326
- Minimum mapping unit: 0.5 ha
- Confidence threshold: 0.75
`,
      },
      {
        id: "f1-classify",
        path: "scripts/classify.py",
        language: "python",
        content: `"""Land cover classification script."""
import json
from pathlib import Path

def classify(imagery_path: str, output_dir: str) -> dict:
    """
    Run land cover classification on the input imagery.

    Args:
        imagery_path: Path to the multi-spectral GeoTIFF.
        output_dir:   Directory to write the output class raster.

    Returns:
        dict with keys: output_path, class_distribution
    """
    # TODO: integrate with your ML backend
    output_path = Path(output_dir) / "land_cover.tif"
    class_distribution = {
        "forest": 0.32,
        "cropland": 0.41,
        "urban": 0.15,
        "water": 0.07,
        "barren": 0.05,
    }
    return {"output_path": str(output_path), "class_distribution": class_distribution}


if __name__ == "__main__":
    import sys
    result = classify(sys.argv[1], sys.argv[2])
    print(json.dumps(result, indent=2))
`,
      },
      {
        id: "f1-config",
        path: "assets/config.json",
        language: "json",
        content: JSON.stringify(
          {
            model: "sentinel2-lc-v2",
            bands: ["B02", "B03", "B04", "B08", "B11", "B12"],
            classes: ["forest", "cropland", "urban", "water", "barren"],
            confidence_threshold: 0.75,
          },
          null,
          2,
        ),
      },
      {
        id: "f1-ref",
        path: "references/dataset-guide.md",
        language: "markdown",
        content: `# Dataset Reference

## Sentinel-2 Band Guide

| Band | Name         | Central λ (nm) | Use              |
|------|--------------|----------------|------------------|
| B02  | Blue         | 490            | Visible          |
| B03  | Green        | 560            | Visible          |
| B04  | Red          | 665            | Visible / NDVI   |
| B08  | NIR          | 842            | NDVI             |
| B11  | SWIR-1       | 1610           | Moisture content |
| B12  | SWIR-2       | 2190           | Bare soil        |

## Common Indices

- **NDVI** = (B08 - B04) / (B08 + B04)  
- **NDWI** = (B03 - B08) / (B03 + B08)  
- **NDBI** = (B11 - B08) / (B11 + B08)  
`,
      },
    ],
    createdAt: "2026-02-15",
    updatedAt: "2026-02-20",
  },
  {
    id: "pkg-2",
    name: "hydrological-risk",
    description: "Flood risk analysis using InVEST Annual Water Yield model.",
    files: [
      {
        id: "f2-skills",
        path: "skills.md",
        language: "markdown",
        content: `# Skill: Hydrological Risk Assessment

## Purpose
Assess watershed flood risk using the InVEST Annual Water Yield model.
Use this skill when the user asks about flooding, drainage, or water yield estimation.

## Instructions
1. Collect DEM, land use / land cover (LULC), and biophysical table from the context.
2. Configure model parameters via \`assets/invest_config.json\`.
3. Execute \`scripts/run_invest.py\` with the InVEST Python API.
4. Parse outputs and generate the risk report using \`scripts/report.py\`.

## Notes
- Requires InVEST >= 3.14
- DEM resolution should be ≤ 30 m for accurate results
`,
      },
      {
        id: "f2-run",
        path: "scripts/run_invest.py",
        language: "python",
        content: `"""Run InVEST Annual Water Yield model."""
import json, natcap.invest.annual_water_yield as awy

def run(config_path: str) -> str:
    with open(config_path) as f:
        args = json.load(f)
    awy.execute(args)
    return args["workspace_dir"]
`,
      },
      {
        id: "f2-config",
        path: "assets/invest_config.json",
        language: "json",
        content: JSON.stringify(
          {
            workspace_dir: "/tmp/awy_output",
            lulc_path: "assets/lulc.tif",
            depth_to_root_rest_layer_path: "assets/root_depth.tif",
            pawc_path: "assets/pawc.tif",
            eto_path: "assets/eto.tif",
            precip_path: "assets/precip.tif",
            biophysical_table_path: "assets/biophysical.csv",
          },
          null,
          2,
        ),
      },
    ],
    createdAt: "2026-02-17",
    updatedAt: "2026-02-22",
  },
]

export default function SkillsWorkbenchPage() {
  const t = useTranslations("SkillsWorkbench")

  //  State 
  const [packages, setPackages] = React.useState<SkillPackage[]>([])
  const [loading, setLoading] = React.useState(true)
  const [selectedPkgId, setSelectedPkgId] = React.useState<string | null>(null)
  const [selectedFileId, setSelectedFileId] = React.useState<string | null>(null)

  // Dialog state
  const [newSkillOpen, setNewSkillOpen] = React.useState(false)
  const [addFileOpen, setAddFileOpen] = React.useState(false)
  const [addFileFolder, setAddFileFolder] = React.useState<string | null>(null)

  // Delete confirmation state
  const [deletePkgId, setDeletePkgId] = React.useState<string | null>(null)
  const [deleteFileId, setDeleteFileId] = React.useState<string | null>(null)

  // Dashboard vs. editor view
  const isEditor = selectedPkgId !== null

  //  Load from API on mount 
  React.useEffect(() => {
    setLoading(true)
    skillService
      .listSkills()
      .then((data) => setPackages(data.length > 0 ? data : INITIAL_PACKAGES))
      .catch(() => setPackages(INITIAL_PACKAGES))
      .finally(() => setLoading(false))
  }, [])

  //  Derived 
  const selectedPkg = packages.find((p) => p.id === selectedPkgId) ?? null
  const selectedFile = selectedPkg?.files.find((f) => f.id === selectedFileId) ?? null
  const deletePkg = packages.find((p) => p.id === deletePkgId) ?? null
  const deleteFile = selectedPkg?.files.find((f) => f.id === deleteFileId) ?? null

  //  Helpers 
  const updatePkg = React.useCallback(
    async (updated: SkillPackage) => {
      const now = new Date().toISOString().slice(0, 10)
      const withTs = { ...updated, updatedAt: now }
      setPackages((prev) => prev.map((p) => (p.id === withTs.id ? withTs : p)))
      await skillService.saveSkill(withTs)
    },
    [],
  )

  //  Package operations 
  const handleCreatePackage = async (name: string, description: string) => {
    const pkg = { ...createEmptyPackage(name), description }
    setPackages((prev) => [pkg, ...prev])
    setSelectedPkgId(pkg.id)
    setSelectedFileId(pkg.files[0].id)
    await skillService.saveSkill(pkg).catch(console.error)
  }

  const handleSelectPackage = (id: string) => {
    setSelectedPkgId(id)
    const pkg = packages.find((p) => p.id === id)
    setSelectedFileId(pkg?.files[0]?.id ?? null)
  }

  const requestDeletePackage = (id: string) => setDeletePkgId(id)

  const handleConfirmDeletePackage = async () => {
    if (!deletePkgId) return
    const id = deletePkgId
    setDeletePkgId(null)
    setPackages((prev) => prev.filter((p) => p.id !== id))
    if (selectedPkgId === id) { setSelectedPkgId(null); setSelectedFileId(null) }
    await skillService.deleteSkill(id).catch(console.error)
  }

  //  File operations 
  const handleSaveFile = async (file: SkillFile) => {
    if (!selectedPkg) return
    try {
      await updatePkg({ ...selectedPkg, files: selectedPkg.files.map((f) => (f.id === file.id ? file : f)) })
      toast.success(t("saveSuccess"))
    } catch {
      toast.error(t("saveFailed"))
    }
  }

  const handleAddFile = async (path: string) => {
    if (!selectedPkg) return
    const newFile: SkillFile = { id: `f-${Date.now()}`, path, content: "", language: languageFromPath(path) }
    await updatePkg({ ...selectedPkg, files: [...selectedPkg.files, newFile] }).catch(console.error)
    setSelectedFileId(newFile.id)
  }

  const requestDeleteFile = (fileId: string) => setDeleteFileId(fileId)

  const handleConfirmDeleteFile = async () => {
    if (!selectedPkg || !deleteFileId) return
    const id = deleteFileId
    setDeleteFileId(null)
    await updatePkg({ ...selectedPkg, files: selectedPkg.files.filter((f) => f.id !== id) }).catch(console.error)
    if (selectedFileId === id) setSelectedFileId(null)
  }

  const openAddFile = (folder: string | null) => { setAddFileFolder(folder); setAddFileOpen(true) }
  const handleOpenEditor = (pkg: SkillPackage) => { setSelectedPkgId(pkg.id); setSelectedFileId(pkg.files[0]?.id ?? null) }
  const handleBackToDashboard = () => { setSelectedPkgId(null); setSelectedFileId(null) }

  //  Loading skeleton 
  if (loading) {
    return (
      <div className="flex h-full flex-col overflow-y-auto bg-slate-50/50 p-8 dark:bg-transparent">
        <div className="mb-8 flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-lg border bg-card p-5 shadow-sm space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  //  Dashboard view 
  if (!isEditor) {
    return (
      <>
        <SkillDashboard
          packages={packages}
          onCreate={() => setNewSkillOpen(true)}
          onEdit={handleOpenEditor}
          onDelete={requestDeletePackage}
        />
        <NewSkillDialog open={newSkillOpen} onOpenChange={setNewSkillOpen} onCreate={handleCreatePackage} />
        <DeleteConfirmDialog
          open={deletePkgId !== null}
          onOpenChange={(o) => { if (!o) setDeletePkgId(null) }}
          title={t("confirmDeleteTitle")}
          description={t("confirmDeletePkgDesc", { name: deletePkg?.name ?? "" })}
          cancelLabel={t("cancel")}
          confirmLabel={t("delete")}
          onConfirm={handleConfirmDeletePackage}
        />
      </>
    )
  }

  //  Editor view 
  return (
    <>
      <div className="flex h-full flex-col">
        <ResizablePanelGroup direction="horizontal" className="h-full items-stretch">
          <ResizablePanel defaultSize={18} minSize={14} maxSize={28} className="flex flex-col">
            <div className="shrink-0 border-b border-border bg-muted/40 p-2">
              <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground" onClick={handleBackToDashboard}>
                <ArrowLeft className="h-4 w-4" />
                {t("backToDashboard")}
              </Button>
            </div>
            <SkillPackageList
              packages={packages}
              selectedId={selectedPkgId}
              onSelect={handleSelectPackage}
              onCreate={() => setNewSkillOpen(true)}
              onDelete={requestDeletePackage}
              className="flex-1 border-t-0"
            />
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel defaultSize={18} minSize={14} maxSize={28}>
            {selectedPkg ? (
              <SkillFileTree
                pkg={selectedPkg}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onAddFile={openAddFile}
                onDeleteFile={requestDeleteFile}
              />
            ) : (
              <div className="flex h-full items-center justify-center border-r border-border bg-card">
                <p className="px-4 text-center text-xs text-muted-foreground">{t("selectPackageHint")}</p>
              </div>
            )}
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel defaultSize={64} minSize={40}>
            <SkillFileEditor file={selectedFile} onSave={handleSaveFile} />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <NewSkillDialog open={newSkillOpen} onOpenChange={setNewSkillOpen} onCreate={handleCreatePackage} />

      <AddFileDialog open={addFileOpen} defaultFolder={addFileFolder} onOpenChange={setAddFileOpen} onAdd={handleAddFile} />

      <DeleteConfirmDialog
        open={deletePkgId !== null}
        onOpenChange={(o) => { if (!o) setDeletePkgId(null) }}
        title={t("confirmDeleteTitle")}
        description={t("confirmDeletePkgDesc", { name: deletePkg?.name ?? "" })}
        cancelLabel={t("cancel")}
        confirmLabel={t("delete")}
        onConfirm={handleConfirmDeletePackage}
      />

      <DeleteConfirmDialog
        open={deleteFileId !== null}
        onOpenChange={(o) => { if (!o) setDeleteFileId(null) }}
        title={t("confirmDeleteFileTitle")}
        description={t("confirmDeleteFileDesc", { name: deleteFile?.path ?? "" })}
        cancelLabel={t("cancel")}
        confirmLabel={t("delete")}
        onConfirm={handleConfirmDeleteFile}
      />
    </>
  )
}
