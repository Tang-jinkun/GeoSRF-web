"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { assetService } from "@/app/api/assetService";
import { AssetUploadDialog } from "./upload-dialog";
import { RenameDialog } from "./rename-dialog";
import { NewFolderDialog } from "./new-folder-dialog";

import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  File,
  FileImage,
  FileText,
  FileJson,
  FileSpreadsheet,
  FileVideo,
  FileAudio,
  Map,
  Download,
  Eye,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
  Search,
  Home,
  MoreHorizontal,
  Loader2,
  FolderPlus,
  MoveRight,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// ─── Types ──────────────────────────────────────────────────────────────────

export type Asset = {
  key: string;
  name: string;
  size: number;
  type: string;
  status: string;
  lastModified: string;
  url?: string;
  tags?: string[];
  owner?: string;
  folderPath?: string;
};

type FolderNode = {
  name: string;
  path: string;
  children: FolderNode[];
};

type ViewMode = "grid" | "list";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function buildFolderTree(paths: string[]): FolderNode {
  const root: FolderNode = { name: "root", path: "", children: [] };
  for (const p of paths) {
    if (!p || !p.trim()) continue;
    const parts = p.split("/").filter(Boolean);
    let current = root;
    let currentPath = "";
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      let child = current.children.find((c) => c.name === part);
      if (!child) {
        child = { name: part, path: currentPath, children: [] };
        current.children.push(child);
      }
      current = child;
    }
  }
  return root;
}

function getFileIcon(type: string, className = "h-8 w-8") {
  const t = type.toUpperCase();
  if (["JPG", "JPEG", "PNG", "TIF", "TIFF", "GIF", "BMP", "WEBP"].includes(t))
    return <FileImage className={cn(className, "text-blue-500")} />;
  if (["PDF", "DOCX", "DOC"].includes(t))
    return <FileText className={cn(className, "text-red-500")} />;
  if (["JSON", "GEOJSON"].includes(t))
    return <FileJson className={cn(className, "text-yellow-500")} />;
  if (["HTML", "HTM"].includes(t))
    return <FileText className={cn(className, "text-orange-500")} />;
  if (["CSV", "XLSX", "XLS"].includes(t))
    return <FileSpreadsheet className={cn(className, "text-green-500")} />;
  if (["MP4", "AVI", "MOV", "MKV"].includes(t))
    return <FileVideo className={cn(className, "text-purple-500")} />;
  if (["MP3", "WAV", "OGG"].includes(t))
    return <FileAudio className={cn(className, "text-pink-500")} />;
  if (["SHP", "KML", "KMZ", "GPKG"].includes(t))
    return <Map className={cn(className, "text-emerald-500")} />;
  return <File className={cn(className, "text-muted-foreground")} />;
}

function getBreadcrumbs(path: string): { name: string; path: string }[] {
  if (!path) return [];
  const parts = path.split("/").filter(Boolean);
  return parts.map((name, i) => ({
    name,
    path: parts.slice(0, i + 1).join("/"),
  }));
}

// ─── FolderTreeNode component ────────────────────────────────────────────────

function FolderTreeNode({
  node,
  currentPath,
  onSelect,
  level,
}: {
  node: FolderNode;
  currentPath: string;
  onSelect: (path: string) => void;
  level: number;
}) {
  const [expanded, setExpanded] = useState(
    currentPath === node.path ||
      currentPath.startsWith(node.path ? node.path + "/" : "ROOT_")
  );
  const isSelected = currentPath === node.path;
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer select-none text-sm transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          isSelected && "bg-accent text-accent-foreground font-medium"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => {
          setExpanded(!expanded);
          onSelect(node.path);
        }}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {expanded && hasChildren ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-yellow-500" />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-yellow-500" />
        )}
        <span className="truncate">{node.path === "" ? "Root" : node.name}</span>
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <FolderTreeNode
              key={child.path}
              node={child}
              currentPath={currentPath}
              onSelect={onSelect}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main FileExplorer ───────────────────────────────────────────────────────

export function FileExplorer({ initialFolder }: { initialFolder?: string }) {
  const { data: session, status } = useSession();
  const backendToken = (session as any)?.backendToken as string | undefined;
  const router = useRouter();
  const t = useTranslations("FileExplorer");

  const [allAssets, setAllAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState<string>(initialFolder ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [localFolders, setLocalFolders] = useState<string[]>([]);

  // Dialogs – files
  const [renameTarget, setRenameTarget] = useState<Asset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);

  // Dialogs – folders
  const [renameFolderTarget, setRenameFolderTarget] = useState<string | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<string | null>(null);
  const [folderActionLoading, setFolderActionLoading] = useState(false);

  // Multi-select
  const [selectMode, setSelectMode] = useState(false);
  const [selectedFileKeys, setSelectedFileKeys] = useState<Set<string>>(new Set());
  const [selectedFolderPaths, setSelectedFolderPaths] = useState<Set<string>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [batchDeleteLoading, setBatchDeleteLoading] = useState(false);

  // ── Data fetching ────────────────────────────────────────────────────────

  const fetchAssets = useCallback(async () => {
    if (!backendToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [assets, folderPaths] = await Promise.all([
        assetService.listAssets(backendToken),
        assetService.listFolderPaths(backendToken).catch(() => [] as string[]),
      ]);
      setAllAssets(assets);
      setLocalFolders(folderPaths);
    } catch (err) {
      console.error(err);
      toast.error(t("failedToLoad"));
    } finally {
      setLoading(false);
    }
  }, [backendToken, t]);

  useEffect(() => {
    if (status === "authenticated" && backendToken) {
      fetchAssets();
    }
  }, [fetchAssets, status, backendToken]);

  // Clear selection when navigating folders
  useEffect(() => {
    setSelectedFileKeys(new Set());
    setSelectedFolderPaths(new Set());
    setSelectMode(false);
  }, [currentPath]);

  // ── Derived state ────────────────────────────────────────────────────────

  const allFolderPaths = useMemo(() => {
    const fromAssets = allAssets
      .map((a) => a.folderPath ?? "")
      .filter(Boolean);
    const combined = Array.from(new Set([...fromAssets, ...localFolders])).sort();
    return combined;
  }, [allAssets, localFolders]);

  const folderTree = useMemo(
    () => buildFolderTree(allFolderPaths),
    [allFolderPaths]
  );

  const displayedFiles = useMemo(() => {
    const inFolder = searchQuery
      ? allAssets.filter((a) =>
          a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.type.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : allAssets.filter((a) => (a.folderPath ?? "") === currentPath);
    // Filter out virtual folder marker assets
    return inFolder.filter((a) => a.type !== "FOLDER");
  }, [allAssets, currentPath, searchQuery]);

  const breadcrumbs = useMemo(() => getBreadcrumbs(currentPath), [currentPath]);

  const hasSelection = selectedFileKeys.size > 0 || selectedFolderPaths.size > 0;
  const selectionCount = selectedFileKeys.size + selectedFolderPaths.size;

  const toggleFileSelect = (key: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedFileKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const toggleFolderSelect = (path: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedFolderPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path); else next.add(path);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedFileKeys(new Set());
    setSelectedFolderPaths(new Set());
    setSelectMode(false);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!deleteTarget || !backendToken) return;
    setDeleteLoading(true);
    try {
      await assetService.deleteAsset(deleteTarget.key, backendToken);
      toast.success(t("deleteSuccess"));
      setDeleteTarget(null);
      fetchAssets();
    } catch {
      toast.error(t("deleteFailed"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleRename = async (key: string, newName: string) => {
    if (!backendToken) return;
    try {
      await assetService.renameAsset(key, newName, backendToken);
      toast.success(t("renameSuccess"));
      fetchAssets();
    } catch {
      toast.error(t("renameFailed"));
    }
  };

  const handleMove = async (key: string, targetFolder: string) => {
    if (!backendToken) return;
    try {
      await assetService.moveAsset(key, targetFolder, backendToken);
      toast.success(t("moveSuccess"));
      fetchAssets();
    } catch {
      toast.error(t("moveFailed"));
    }
  };

  const handleCreateFolder = async (name: string) => {
    const newPath = currentPath ? `${currentPath}/${name}` : name;
    try {
      await assetService.createFolder(newPath, backendToken);
      await fetchAssets(); // refresh so localFolders includes the new path from backend
    } catch {
      toast.error(t("failedToLoad"));
    }
    setCurrentPath(newPath);
  };

  const handleFolderRename = async (folderPath: string, newName: string) => {
    if (!backendToken) return;
    setFolderActionLoading(true);
    try {
      await assetService.renameFolder(folderPath, newName, backendToken);
      toast.success(t("renameFolderSuccess"));
      fetchAssets();
      // If the renamed folder is currently open, navigate to the new path
      const lastSlash = folderPath.lastIndexOf('/');
      const parent = lastSlash >= 0 ? folderPath.substring(0, lastSlash) : '';
      const newPath = parent ? `${parent}/${newName}` : newName;
      if (currentPath === folderPath || currentPath.startsWith(folderPath + '/')) {
        setCurrentPath(currentPath.replace(folderPath, newPath));
      }
    } catch {
      toast.error(t("renameFolderFailed"));
    } finally {
      setFolderActionLoading(false);
      setRenameFolderTarget(null);
    }
  };

  const handleFolderDelete = async () => {
    if (!deleteFolderTarget || !backendToken) return;
    setFolderActionLoading(true);
    try {
      await assetService.deleteFolder(deleteFolderTarget, backendToken);
      toast.success(t("deleteFolderSuccess"));
      if (currentPath === deleteFolderTarget || currentPath.startsWith(deleteFolderTarget + '/')) {
        setCurrentPath('');
      }
      fetchAssets();
    } catch {
      toast.error(t("deleteFolderFailed"));
    } finally {
      setFolderActionLoading(false);
      setDeleteFolderTarget(null);
    }
  };

  const handleFolderMove = async (folderPath: string, newParentPath: string) => {
    if (!backendToken) return;
    try {
      await assetService.moveFolder(folderPath, newParentPath, backendToken);
      toast.success(t("moveFolderSuccess"));
      fetchAssets();
    } catch {
      toast.error(t("moveFolderFailed"));
    }
  };

  const handleFolderDoubleClick = (folderPath: string) => {
    setCurrentPath(folderPath);
  };

  const handleBatchDelete = async () => {
    if (!backendToken) return;
    setBatchDeleteLoading(true);
    try {
      await Promise.all([
        ...[...selectedFileKeys].map((key) => assetService.deleteAsset(key, backendToken)),
        ...[...selectedFolderPaths].map((path) => assetService.deleteFolder(path, backendToken)),
      ]);
      toast.success(t("batchDeleteSuccess"));
      clearSelection();
      fetchAssets();
    } catch {
      toast.error(t("batchDeleteFailed"));
    } finally {
      setBatchDeleteLoading(false);
      setBatchDeleteOpen(false);
    }
  };

  const handleBatchMove = async (targetFolder: string) => {
    if (!backendToken) return;
    try {
      await Promise.all([
        ...[...selectedFileKeys].map((key) => assetService.moveAsset(key, targetFolder, backendToken)),
        ...[...selectedFolderPaths].map((path) => assetService.moveFolder(path, targetFolder, backendToken)),
      ]);
      toast.success(t("batchMoveSuccess"));
      clearSelection();
      fetchAssets();
    } catch {
      toast.error(t("batchMoveFailed"));
    }
  };

  // ── Sub-folder listing for current dir ──────────────────────────────────

  const subFolders = useMemo(() => {
    const prefix = currentPath ? `${currentPath}/` : "";
    const directChildren = allFolderPaths
      .filter((p) => {
        if (!p.startsWith(prefix)) return false;
        const rest = p.slice(prefix.length);
        return !rest.includes("/");
      })
      .map((p) => ({
        path: p,
        name: p.slice(prefix.length),
      }));
    return directChildren;
  }, [allFolderPaths, currentPath]);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <TooltipProvider delayDuration={500}>
      <div className="flex h-[calc(100vh-10rem)] min-h-[600px] border rounded-lg overflow-hidden bg-background">
        {/* ── Left Sidebar ── */}
        <div className="w-56 shrink-0 border-r bg-muted/30 flex flex-col">
          <div className="p-3 border-b">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t("folders")}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            <FolderTreeNode
              node={folderTree}
              currentPath={currentPath}
              onSelect={setCurrentPath}
              level={0}
            />
          </div>
        </div>

        {/* ── Main Area ── */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Toolbar */}
          <div className="flex items-center gap-2 px-4 py-2.5 border-b flex-wrap">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1 text-sm flex-1 min-w-0 overflow-hidden">
              <button
                onClick={() => setCurrentPath("")}
                className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <Home className="h-4 w-4" />
              </button>
              {breadcrumbs.map((crumb, i) => (
                <span key={crumb.path} className="flex items-center gap-1 min-w-0">
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <button
                    onClick={() => setCurrentPath(crumb.path)}
                    className={cn(
                      "truncate transition-colors hover:text-foreground",
                      i === breadcrumbs.length - 1
                        ? "text-foreground font-medium"
                        : "text-muted-foreground"
                    )}
                  >
                    {crumb.name}
                  </button>
                </span>
              ))}
            </nav>

            {/* Search */}
            <div className="relative shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 w-48 text-sm"
              />
            </div>

            {/* New Folder */}
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              onClick={() => setNewFolderOpen(true)}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {t("newFolder")}
            </Button>

            {/* Upload */}
            <AssetUploadDialog
              onUploadSuccess={fetchAssets}
              targetFolder={currentPath}
            />

            {/* Select mode toggle */}
            <Button
              variant={selectMode ? "secondary" : "outline"}
              size="sm"
              className="h-8 gap-1.5"
              onClick={() => {
                if (selectMode) clearSelection();
                else setSelectMode(true);
              }}
            >
              <Check className="h-3.5 w-3.5" />
              {selectMode ? t("exitSelect") : t("select")}
            </Button>

            {/* View toggle */}
            <div className="flex rounded-md border overflow-hidden shrink-0">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                className="rounded-none h-8 w-8 p-0 border-0"
                onClick={() => setViewMode("grid")}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                className="rounded-none h-8 w-8 p-0 border-0"
                onClick={() => setViewMode("list")}
              >
                <List className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Batch selection bar */}
          {hasSelection && (
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border-b text-sm shrink-0">
              <span className="font-medium text-primary">
                {t("selected", { count: selectionCount })}
              </span>
              <div className="flex-1" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-7 gap-1.5">
                    <MoveRight className="h-3.5 w-3.5" />
                    {t("moveTo")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-56 overflow-y-auto">
                  {["Root", ...allFolderPaths].map((p, i) => (
                    <DropdownMenuItem key={i} onClick={() => handleBatchMove(i === 0 ? "" : p)}>
                      <Folder className="mr-2 h-3.5 w-3.5 text-yellow-500" />
                      {i === 0 ? t("rootFolder") : p}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="destructive"
                size="sm"
                className="h-7 gap-1.5"
                onClick={() => setBatchDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("delete")}
              </Button>
              <Button variant="ghost" size="sm" className="h-7" onClick={clearSelection}>
                {t("clearSelection")}
              </Button>
            </div>
          )}

          {/* Content area */}
          <div className="flex-1 overflow-y-auto p-4">
            {loading ? (
              <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{t("loading")}</span>
              </div>
            ) : viewMode === "grid" ? (
              <GridView
                files={displayedFiles}
                subFolders={searchQuery ? [] : subFolders}
                allFolderPaths={allFolderPaths}
                currentPath={currentPath}
                t={t}
                selectMode={selectMode}
                onPreview={(a) => router.push(`/assets/preview?key=${encodeURIComponent(a.key)}`)}
                onDownload={(a) => window.open(a.url, "_blank")}
                onRename={(a) => setRenameTarget(a)}
                onDelete={(a) => setDeleteTarget(a)}
                onMove={handleMove}
                onFolderOpen={handleFolderDoubleClick}
                onFolderRename={(path) => setRenameFolderTarget(path)}
                onFolderDelete={(path) => setDeleteFolderTarget(path)}
                onFolderMove={handleFolderMove}
                selectedFileKeys={selectedFileKeys}
                selectedFolderPaths={selectedFolderPaths}
                onToggleFileSelect={toggleFileSelect}
                onToggleFolderSelect={toggleFolderSelect}
              />
            ) : (
              <ListView
                files={displayedFiles}
                subFolders={searchQuery ? [] : subFolders}
                allFolderPaths={allFolderPaths}
                currentPath={currentPath}
                t={t}
                selectMode={selectMode}
                onPreview={(a) => router.push(`/assets/preview?key=${encodeURIComponent(a.key)}`)}
                onDownload={(a) => window.open(a.url, "_blank")}
                onRename={(a) => setRenameTarget(a)}
                onDelete={(a) => setDeleteTarget(a)}
                onMove={handleMove}
                onFolderOpen={handleFolderDoubleClick}
                onFolderRename={(path) => setRenameFolderTarget(path)}
                onFolderDelete={(path) => setDeleteFolderTarget(path)}
                onFolderMove={handleFolderMove}
                selectedFileKeys={selectedFileKeys}
                selectedFolderPaths={selectedFolderPaths}
                onToggleFileSelect={toggleFileSelect}
                onToggleFolderSelect={toggleFolderSelect}
              />
            )}
          </div>

          {/* Status bar */}
          <div className="px-4 py-1.5 border-t bg-muted/20 text-xs text-muted-foreground flex gap-4">
            <span>
              {t("itemCount", {
                count: displayedFiles.length + (searchQuery ? 0 : subFolders.length),
              })}
            </span>
            {!searchQuery && (
              <span>
                {t("folderCount", { count: subFolders.length })} &nbsp;·&nbsp;
                {t("fileCount", { count: displayedFiles.length })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Dialogs ── */}
      <RenameDialog
        open={!!renameTarget}
        currentName={renameTarget?.name ?? ""}
        onClose={() => setRenameTarget(null)}
        onConfirm={(newName: string) => {
          if (renameTarget) handleRename(renameTarget.key, newName);
          setRenameTarget(null);
        }}
      />
    {/* Rename Folder dialog */}
    <RenameDialog
      open={!!renameFolderTarget}
      currentName={renameFolderTarget?.split('/').pop() ?? ''}
      onClose={() => setRenameFolderTarget(null)}
      onConfirm={(newName: string) => {
        if (renameFolderTarget) handleFolderRename(renameFolderTarget, newName);
      }}
    />
    <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmDesc", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteLoading}
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Delete folder confirm */}
      <AlertDialog
        open={!!deleteFolderTarget}
        onOpenChange={(open) => !open && setDeleteFolderTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteFolderConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteFolderConfirmDesc", { name: deleteFolderTarget?.split('/').pop() ?? '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={folderActionLoading}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={folderActionLoading}
              onClick={handleFolderDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {folderActionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Batch delete confirm */}
      <AlertDialog open={batchDeleteOpen} onOpenChange={(open) => !open && setBatchDeleteOpen(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("batchDeleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("batchDeleteConfirmDesc", { count: selectionCount })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={batchDeleteLoading}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={batchDeleteLoading}
              onClick={handleBatchDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {batchDeleteLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}

// ─── File Action Menu ─────────────────────────────────────────────────────────

function FileActionMenu({
  asset,
  allFolderPaths,
  t,
  onPreview,
  onDownload,
  onRename,
  onDelete,
  onMove,
}: {
  asset: Asset;
  allFolderPaths: string[];
  t: (key: string, params?: Record<string, string | number>) => string;
  onPreview: (a: Asset) => void;
  onDownload: (a: Asset) => void;
  onRename: (a: Asset) => void;
  onDelete: (a: Asset) => void;
  onMove: (key: string, folder: string) => void;
}) {
  const moveTargets = ["", ...allFolderPaths].filter(
    (p) => p !== (asset.folderPath ?? "")
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs truncate max-w-[160px]">
          {asset.name}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onPreview(asset)}>
          <Eye className="mr-2 h-4 w-4" />
          {t("preview")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDownload(asset)}>
          <Download className="mr-2 h-4 w-4" />
          {t("download")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onRename(asset)}>
          <Pencil className="mr-2 h-4 w-4" />
          {t("rename")}
        </DropdownMenuItem>
        {moveTargets.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <MoveRight className="mr-2 h-4 w-4" />
              {t("moveTo")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-48 overflow-y-auto">
              {moveTargets.map((p) => (
                <DropdownMenuItem key={p} onClick={() => onMove(asset.key, p)}>
                  <Folder className="mr-2 h-3.5 w-3.5 text-yellow-500" />
                  {p === "" ? t("rootFolder") : p}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onDelete(asset)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Folder Action Menu ───────────────────────────────────────────────────────

function FolderActionMenu({
  folderPath,
  allFolderPaths,
  currentPath,
  t,
  onRename,
  onDelete,
  onMove,
}: {
  folderPath: string;
  allFolderPaths: string[];
  currentPath: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  onRename: (path: string) => void;
  onDelete: (path: string) => void;
  onMove: (path: string, newParent: string) => void;
}) {
  // Move targets: all folder paths except the folder itself and its children
  const moveTargets = ["", ...allFolderPaths].filter(
    (p) => p !== folderPath && !p.startsWith(folderPath + "/")
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs truncate max-w-[160px]">
          {folderPath.split("/").pop()}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onRename(folderPath)}>
          <Pencil className="mr-2 h-4 w-4" />
          {t("rename")}
        </DropdownMenuItem>
        {moveTargets.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <MoveRight className="mr-2 h-4 w-4" />
              {t("moveTo")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-48 overflow-y-auto">
              {moveTargets.map((p) => (
                <DropdownMenuItem key={p} onClick={() => onMove(folderPath, p)}>
                  <Folder className="mr-2 h-3.5 w-3.5 text-yellow-500" />
                  {p === "" ? t("rootFolder") : p}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onDelete(folderPath)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Grid View ───────────────────────────────────────────────────────────────

function GridView({
  files,
  subFolders,
  allFolderPaths,
  currentPath,
  t,
  selectMode,
  onPreview,
  onDownload,
  onRename,
  onDelete,
  onMove,
  onFolderOpen,
  onFolderRename,
  onFolderDelete,
  onFolderMove,
  selectedFileKeys,
  selectedFolderPaths,
  onToggleFileSelect,
  onToggleFolderSelect,
}: {
  files: Asset[];
  subFolders: { path: string; name: string }[];
  allFolderPaths: string[];
  currentPath: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  selectMode: boolean;
  onPreview: (a: Asset) => void;
  onDownload: (a: Asset) => void;
  onRename: (a: Asset) => void;
  onDelete: (a: Asset) => void;
  onMove: (key: string, folder: string) => void;
  onFolderOpen: (path: string) => void;
  onFolderRename: (path: string) => void;
  onFolderDelete: (path: string) => void;
  onFolderMove: (path: string, newParent: string) => void;
  selectedFileKeys: Set<string>;
  selectedFolderPaths: Set<string>;
  onToggleFileSelect: (key: string, e?: React.MouseEvent) => void;
  onToggleFolderSelect: (path: string, e?: React.MouseEvent) => void;
}) {
  if (subFolders.length === 0 && files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
        <Folder className="h-12 w-12 mb-3 opacity-30" />
        <p className="text-sm">{t("emptyFolder")}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
      {/* Sub-folders */}
      {subFolders.map((sf) => {
        const isSelected = selectedFolderPaths.has(sf.path);
        return (
          <div
            key={sf.path}
            className={cn(
              "group relative flex flex-col items-center gap-2 p-3 rounded-lg border bg-card cursor-pointer hover:bg-accent/50 transition-colors select-none",
              isSelected && "ring-2 ring-primary bg-primary/5"
            )}
            onClick={selectMode ? (e) => onToggleFolderSelect(sf.path, e) : undefined}
            onDoubleClick={!selectMode ? () => onFolderOpen(sf.path) : undefined}
          >
            {isSelected && (
              <div className="absolute top-1 left-1 h-4 w-4 rounded-full bg-primary flex items-center justify-center z-10">
                <Check className="h-2.5 w-2.5 text-primary-foreground" />
              </div>
            )}
            <div className="absolute top-1 right-1">
              <FolderActionMenu
                folderPath={sf.path}
                allFolderPaths={allFolderPaths}
                currentPath={currentPath}
                t={t}
                onRename={onFolderRename}
                onDelete={onFolderDelete}
                onMove={onFolderMove}
              />
            </div>
            <FolderOpen className="h-12 w-12 text-yellow-500" />
            <span className="text-xs text-center font-medium truncate w-full text-center">
              {sf.name}
            </span>
          </div>
        );
      })}

      {/* Files */}
      {files.map((asset) => {
        const isSelected = selectedFileKeys.has(asset.key);
        return (
          <div
            key={asset.key}
            className={cn(
              "group relative flex flex-col items-center gap-2 p-3 rounded-lg border bg-card cursor-pointer hover:bg-accent/50 transition-colors select-none",
              isSelected && "ring-2 ring-primary bg-primary/5"
            )}
            onClick={selectMode ? (e) => onToggleFileSelect(asset.key, e) : undefined}
            onDoubleClick={!selectMode ? () => onPreview(asset) : undefined}
          >
            {isSelected && (
              <div className="absolute top-1 left-1 h-4 w-4 rounded-full bg-primary flex items-center justify-center z-10">
                <Check className="h-2.5 w-2.5 text-primary-foreground" />
              </div>
            )}
            <div className="absolute top-1 right-1">
              <FileActionMenu
                asset={asset}
                allFolderPaths={allFolderPaths}
                t={t}
                onPreview={onPreview}
                onDownload={onDownload}
                onRename={onRename}
                onDelete={onDelete}
                onMove={onMove}
              />
            </div>
            {getFileIcon(asset.type, "h-12 w-12")}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-xs font-medium truncate w-full text-center">
                  {asset.name}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[200px] text-xs">
                <p className="font-medium">{asset.name}</p>
                <p className="text-muted-foreground">{formatBytes(asset.size)}</p>
              </TooltipContent>
            </Tooltip>
            <span className="text-[10px] text-muted-foreground">{formatBytes(asset.size)}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─── List View ───────────────────────────────────────────────────────────────

function ListView({
  files,
  subFolders,
  allFolderPaths,
  currentPath,
  t,
  selectMode,
  onPreview,
  onDownload,
  onRename,
  onDelete,
  onMove,
  onFolderOpen,
  onFolderRename,
  onFolderDelete,
  onFolderMove,
  selectedFileKeys,
  selectedFolderPaths,
  onToggleFileSelect,
  onToggleFolderSelect,
}: {
  files: Asset[];
  subFolders: { path: string; name: string }[];
  allFolderPaths: string[];
  currentPath: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  selectMode: boolean;
  onPreview: (a: Asset) => void;
  onDownload: (a: Asset) => void;
  onRename: (a: Asset) => void;
  onDelete: (a: Asset) => void;
  onMove: (key: string, folder: string) => void;
  onFolderOpen: (path: string) => void;
  onFolderRename: (path: string) => void;
  onFolderDelete: (path: string) => void;
  onFolderMove: (path: string, newParent: string) => void;
  selectedFileKeys: Set<string>;
  selectedFolderPaths: Set<string>;
  onToggleFileSelect: (key: string, e?: React.MouseEvent) => void;
  onToggleFolderSelect: (path: string, e?: React.MouseEvent) => void;
}) {
  if (subFolders.length === 0 && files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
        <Folder className="h-12 w-12 mb-3 opacity-30" />
        <p className="text-sm">{t("emptyFolder")}</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground text-xs">
            <th className="pb-2 text-left font-medium pl-2">{t("colName")}</th>
            <th className="pb-2 text-left font-medium">{t("colType")}</th>
            <th className="pb-2 text-left font-medium">{t("colSize")}</th>
            <th className="pb-2 text-left font-medium">{t("colModified")}</th>
            <th className="pb-2 text-right font-medium pr-2">{t("colActions")}</th>
          </tr>
        </thead>
        <tbody>
          {/* Sub-folders */}
          {subFolders.map((sf) => {
            const isSelected = selectedFolderPaths.has(sf.path);
            return (
              <tr
                key={sf.path}
                className={cn(
                  "border-b cursor-pointer group transition-colors",
                  isSelected ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent/40"
                )}
                onClick={selectMode ? (e) => onToggleFolderSelect(sf.path, e) : undefined}
                onDoubleClick={!selectMode ? () => onFolderOpen(sf.path) : undefined}
              >
                <td className="py-2 pl-2">
                  <div className="flex items-center gap-2">
                    {isSelected ? (
                      <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 text-primary-foreground" />
                      </div>
                    ) : (
                      <Folder className="h-4 w-4 text-yellow-500 shrink-0" />
                    )}
                    <span className="font-medium truncate max-w-[200px]">{sf.name}</span>
                  </div>
                </td>
                <td className="py-2 text-muted-foreground">{t("folder")}</td>
                <td className="py-2 text-muted-foreground">—</td>
                <td className="py-2 text-muted-foreground">—</td>
                <td className="py-2 pr-2 text-right">
                  <FolderActionMenu
                    folderPath={sf.path}
                    allFolderPaths={allFolderPaths}
                    currentPath={currentPath}
                    t={t}
                    onRename={onFolderRename}
                    onDelete={onFolderDelete}
                    onMove={onFolderMove}
                  />
                </td>
              </tr>
            );
          })}

          {/* Files */}
          {files.map((asset) => {
            const isSelected = selectedFileKeys.has(asset.key);
            return (
              <tr
                key={asset.key}
                className={cn(
                  "border-b cursor-pointer group transition-colors",
                  isSelected ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent/40"
                )}
                onClick={selectMode ? (e) => onToggleFileSelect(asset.key, e) : undefined}
                onDoubleClick={!selectMode ? () => onPreview(asset) : undefined}
              >
                <td className="py-2 pl-2">
                  <div className="flex items-center gap-2">
                    {isSelected ? (
                      <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 text-primary-foreground" />
                      </div>
                    ) : (
                      getFileIcon(asset.type, "h-4 w-4")
                    )}
                    <span className="truncate max-w-[200px]">{asset.name}</span>
                  </div>
                </td>
                <td className="py-2">
                  <Badge variant="outline" className="text-[10px] px-1 py-0">
                    {asset.type}
                  </Badge>
                </td>
                <td className="py-2 font-mono text-xs text-muted-foreground">
                  {formatBytes(asset.size)}
                </td>
                <td className="py-2 text-xs text-muted-foreground">
                  {new Date(asset.lastModified).toLocaleDateString()}
                </td>
                <td className="py-2 pr-2 text-right">
                  <FileActionMenu
                    asset={asset}
                    allFolderPaths={allFolderPaths}
                    t={t}
                    onPreview={onPreview}
                    onDownload={onDownload}
                    onRename={onRename}
                    onDelete={onDelete}
                    onMove={onMove}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
