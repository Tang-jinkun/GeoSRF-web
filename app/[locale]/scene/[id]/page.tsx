"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { useRouter } from "@/i18n/navigation"
import { ArrowLeft, Map, PanelLeft, PanelRight, Save, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import type { ImperativePanelGroupHandle } from "react-resizable-panels"
import { MapboxView } from "@/components/scene/mapbox-view"
import { FilePanel } from "@/components/scene/file-panel"
import { LayerPanelFull } from "@/components/scene/layer-panel-full"
import { AiChatPanel } from "@/components/scene/ai-chat-panel"
import { SceneProvider, useSceneContext } from "@/components/scene/scene-context"
import { MOCK_SCENES } from "@/components/scene/types"

// ── Inner workbench (needs context access for Save) ─────────────────────────
function SceneWorkbenchContent({
  scene,
}: {
  scene: { id: string; name: string }
}) {
  const router = useRouter()
  const { saveScene, lastSaved, panelLayout, setPanelLayout } = useSceneContext()

  const filesPanelOpen = panelLayout.filesOpen
  const rightPanelOpen = panelLayout.rightOpen

  // Imperative handle so we can programmatically restore saved sizes
  const hGroupRef = React.useRef<ImperativePanelGroupHandle>(null)
  const vGroupRef = React.useRef<ImperativePanelGroupHandle>(null)

  // One-time restore: once the context has loaded from localStorage (lastSaved becomes non-null),
  // apply the saved panel sizes imperatively (defaultSize is only honoured on first mount).
  const sizesApplied = React.useRef(false)
  React.useEffect(() => {
    if (sizesApplied.current) return
    if (!lastSaved) return  // snapshot not yet loaded
    sizesApplied.current = true
    const { sizes, leftSizes } = panelLayout
    if (sizes.length >= 2) hGroupRef.current?.setLayout(sizes)
    if (leftSizes.length === 2) vGroupRef.current?.setLayout(leftSizes)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSaved])

  const savedLabel = lastSaved
    ? `Saved ${lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    : null

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* ── Top toolbar ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-background shrink-0">
        {/* Back */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => router.back()}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Back to scenes</TooltipContent>
        </Tooltip>

        <div className="flex items-center gap-1.5">
          <Map className="h-4 w-4 text-primary shrink-0" />
          <span className="font-semibold text-sm truncate max-w-[200px]">{scene.name}</span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          {/* Toggle file panel */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={filesPanelOpen ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7"
                onClick={() => setPanelLayout({ filesOpen: !filesPanelOpen })}
              >
                <PanelLeft className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{filesPanelOpen ? "Hide files & layers" : "Show files & layers"}</TooltipContent>
          </Tooltip>

          {/* Toggle right panel */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={rightPanelOpen ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7"
                onClick={() => setPanelLayout({ rightOpen: !rightPanelOpen })}
              >
                <PanelRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{rightPanelOpen ? "Hide AI assistant" : "Show AI assistant"}</TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border mx-1" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <Share2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Share scene</TooltipContent>
          </Tooltip>

          {savedLabel && (
            <span className="text-[10px] text-muted-foreground hidden sm:block">{savedLabel}</span>
          )}

          <Button
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => {
              const ok = saveScene()
              if (ok) toast.success("Scene saved", { duration: 2000 })
              else toast.error("Failed to save scene", { duration: 3000 })
            }}
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
        </div>
      </div>

      {/* ── Main workspace ───────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        <ResizablePanelGroup
          ref={hGroupRef}
          direction="horizontal"
          className="flex-1"
          onLayout={(sizes) => setPanelLayout({ sizes })}
        >
          {/* ── Left: Files + Layers ── */}
          {filesPanelOpen && (
            <>
              <ResizablePanel
                defaultSize={22}
                minSize={13}
                maxSize={30}
                className="border-r min-w-0"
              >
                <ResizablePanelGroup
                  ref={vGroupRef}
                  direction="vertical"
                  className="flex h-full flex-col min-w-0"
                  onLayout={(leftSizes) => setPanelLayout({ leftSizes })}
                >
                  {/* File tree */}
                  <ResizablePanel defaultSize={45} minSize={20} maxSize={70}>
                    <FilePanel className="h-full" />
                  </ResizablePanel>
                  <ResizableHandle withHandle />
                  {/* Layer list */}
                  <ResizablePanel defaultSize={55} minSize={25}>
                    <LayerPanelFull className="h-full" />
                  </ResizablePanel>
                </ResizablePanelGroup>
              </ResizablePanel>
              <ResizableHandle withHandle />
            </>
          )}

          {/* ── Center: Map ── */}
          <ResizablePanel defaultSize={filesPanelOpen ? (rightPanelOpen ? 44 : 78) : (rightPanelOpen ? 66 : 100)} minSize={30} className="min-w-0">
            <div className="h-full p-1.5">
              <MapboxView className="h-full w-full" sceneId={scene.id} />
            </div>
          </ResizablePanel>

          {/* ── Right: AI Chat ── */}
          {rightPanelOpen && (
            <>
              <ResizableHandle withHandle />
              <ResizablePanel
                defaultSize={34}
                minSize={24}
                maxSize={48}
                className="border-l min-w-0"
              >
                <AiChatPanel className="h-full" />
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>
    </div>
  )
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function SceneWorkbenchPage() {
  const params = useParams<{ id: string; locale: string }>()

  const scene = MOCK_SCENES.find((s) => s.id === params.id) ?? {
    id: params.id,
    name: "Untitled Scene",
    description: "",
    createdAt: "",
    updatedAt: "",
    layerCount: 0,
  }

  return (
    <TooltipProvider delayDuration={400}>
      <SceneProvider sceneId={params.id}>
        <SceneWorkbenchContent scene={scene} />
      </SceneProvider>
    </TooltipProvider>
  )
}
