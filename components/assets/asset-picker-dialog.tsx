"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { assetService } from "@/app/api/assetService";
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
  Home,
  Search,
  Loader2,
  FolderSearch,
  FolderPlus,
  Check,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Asset } from "./file-explorer";

// ─── Types ───────────────────────────────────────────────────────────────────

type FolderNode = {
  name: string;
  path: string;
  children: FolderNode[];
};

export interface AssetPickerDialogProps {
  open: boolean;
  onClose: () => void;
  /** Called when the user confirms selection */
  onSelect: (assetKey: string, name: string) => void;
  /** 'file' = pick a file; 'folder' = pick a folder path */
  mode?: "file" | "folder";
  /** Restrict selectable file extensions, e.g. ['.tif', '.tiff'] */
  filterExtensions?: string[];
  title?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildFolderTree(paths: string[]): FolderNode {
  const root: FolderNode = { name: "root", path: "", children: [] };
  for (const p of paths) {
    if (!p?.trim()) continue;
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

function getFileIcon(type: string, className = "h-4 w-4") {
  const t = type.toUpperCase();
  if (["JPG", "JPEG", "PNG", "TIF", "TIFF", "GIF", "BMP", "WEBP"].includes(t))
    return <FileImage className={cn(className, "text-blue-500")} />;
  if (["PDF", "DOCX", "DOC"].includes(t))
    return <FileText className={cn(className, "text-red-500")} />;
  if (["JSON", "GEOJSON"].includes(t))
    return <FileJson className={cn(className, "text-yellow-500")} />;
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

// ─── FolderTreeNode ───────────────────────────────────────────────────────────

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
      currentPath.startsWith(node.path ? node.path + "/" : "NEVER_MATCH_ROOT")
  );
  const isSelected = currentPath === node.path;
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer select-none text-sm",
          "hover:bg-accent hover:text-accent-foreground transition-colors",
          isSelected && "bg-accent text-accent-foreground font-medium"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => {
          onSelect(node.path);
          if (hasChildren) setExpanded((e) => !e);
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
          <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-amber-500" />
        )}
        <span className="truncate ml-1">{node.name === "root" ? "/" : node.name}</span>
      </div>
      {expanded &&
        node.children.map((child) => (
          <FolderTreeNode
            key={child.path}
            node={child}
            currentPath={currentPath}
            onSelect={onSelect}
            level={level + 1}
          />
        ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AssetPickerDialog({
  open,
  onClose,
  onSelect,
  mode = "file",
  filterExtensions,
  title,
}: AssetPickerDialogProps) {
  const { data: session } = useSession();
  const backendToken = (session as any)?.backendToken as string | undefined;
  const t = useTranslations("AssetPicker");

  const [assets, setAssets]       = useState<Asset[]>([]);
  const [loading, setLoading]     = useState(false);
  const [currentPath, setCurrentPath] = useState("");
  const [search, setSearch]       = useState("");
  const [selected, setSelected]   = useState<Asset | null>(null);
  const [localFolders, setLocalFolders] = useState<string[]>([]);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  // Reset on open
  useEffect(() => {
    if (!open) return;
    setCurrentPath("");
    setSelected(null);
    setSearch("");
    setLocalFolders([]);
    setShowNewFolder(false);
    setNewFolderName("");
  }, [open]);

  // Load assets
  useEffect(() => {
    if (!open || !backendToken) return;
    setLoading(true);
    assetService
      .listAssets(backendToken)
      .then((data: Asset[]) => setAssets(Array.isArray(data) ? data : []))
      .catch(() => setAssets([]))
      .finally(() => setLoading(false));
  }, [open, backendToken]);

  // Build folder tree from unique folder paths (including locally created ones)
  const folderTree = useMemo(() => {
    const paths = Array.from(
      new Set([
        ...assets.map((a) => a.folderPath ?? "").filter(Boolean),
        ...localFolders,
      ])
    );
    return buildFolderTree(paths);
  }, [assets, localFolders]);

  // Files in current folder, filtered by extension if needed
  const filesInFolder = useMemo(() => {
    return assets.filter((a) => {
      const inFolder = (a.folderPath ?? "") === currentPath;
      if (!inFolder) return false;
      const matchesSearch =
        !search || a.name.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filterExtensions && filterExtensions.length > 0) {
        const ext = "." + a.type.toLowerCase();
        return filterExtensions.some(
          (fe) => fe.toLowerCase() === ext || fe.toLowerCase() === a.type.toLowerCase()
        );
      }
      return true;
    });
  }, [assets, currentPath, search, filterExtensions]);

  // Sub-folders in current folder
  const subFolders = useMemo(() => {
    const prefix = currentPath ? currentPath + "/" : "";
    return Array.from(
      new Set(
        assets
          .map((a) => a.folderPath ?? "")
          .filter((p) => p.startsWith(prefix) && p !== currentPath)
          .map((p) => {
            const rest = p.slice(prefix.length);
            return rest.split("/")[0];
          })
          .filter(Boolean)
      )
    ).map((name) => ({ name, path: currentPath ? `${currentPath}/${name}` : name }));
  }, [assets, currentPath]);

  const handleConfirm = () => {
    if (mode === "folder") {
      onSelect(currentPath, currentPath || "/");
      onClose();
    } else if (selected) {
      onSelect(selected.key, selected.name);
      onClose();
    }
  };

  const canConfirm =
    mode === "folder" ? true : selected !== null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl h-[580px] flex flex-col gap-0 p-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b">
          <DialogTitle className="flex items-center gap-2">
            <FolderSearch className="h-5 w-5 text-amber-500" />
            {title ?? (mode === "folder" ? t("titleFolder") : t("titleFile"))}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">{t("loading")}</span>
          </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">
            {/* ── Folder tree ── */}
            <div className="w-52 shrink-0 border-r overflow-hidden flex flex-col">
              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b flex items-center justify-between">
                <span>{t("folders")}</span>
                <button
                  type="button"
                  title={t("newFolder")}
                  onClick={() => { setShowNewFolder((v) => !v); setNewFolderName(""); }}
                  className="rounded p-0.5 hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
              </div>
              {showNewFolder && (
                <div className="flex items-center gap-1 px-2 py-1.5 border-b bg-muted/30">
                  <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <Input
                    autoFocus
                    className="h-6 text-xs px-1 flex-1"
                    placeholder={t("newFolderPlaceholder")}
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const trimmed = newFolderName.trim().replace(/[\/\\:*?"<>|]/g, "");
                        if (trimmed) {
                          const newPath = currentPath ? `${currentPath}/${trimmed}` : trimmed;
                          setLocalFolders((prev) => prev.includes(newPath) ? prev : [...prev, newPath]);
                          setCurrentPath(newPath);
                        }
                        setShowNewFolder(false);
                        setNewFolderName("");
                      } else if (e.key === "Escape") {
                        setShowNewFolder(false);
                        setNewFolderName("");
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={!newFolderName.trim()}
                    onClick={() => {
                      const trimmed = newFolderName.trim().replace(/[\/\\:*?"<>|]/g, "");
                      if (trimmed) {
                        const newPath = currentPath ? `${currentPath}/${trimmed}` : trimmed;
                        setLocalFolders((prev) => prev.includes(newPath) ? prev : [...prev, newPath]);
                        setCurrentPath(newPath);
                      }
                      setShowNewFolder(false);
                      setNewFolderName("");
                    }}
                    className="rounded p-0.5 text-green-600 hover:bg-green-50 disabled:opacity-40 transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <ScrollArea className="flex-1">
                <div className="py-1">
                  {/* Root entry */}
                  <div
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer text-sm transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      currentPath === "" && "bg-accent text-accent-foreground font-medium"
                    )}
                    onClick={() => { setCurrentPath(""); setSelected(null); }}
                  >
                    <Home className="h-4 w-4 text-muted-foreground" />
                    <span>{t("root")}</span>
                  </div>
                  {folderTree.children.map((child) => (
                    <FolderTreeNode
                      key={child.path}
                      node={child}
                      currentPath={currentPath}
                      onSelect={(p) => { setCurrentPath(p); setSelected(null); }}
                      level={0}
                    />
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* ── File list ── */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Search bar */}
              {mode === "file" && (
                <div className="px-3 py-2 border-b">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      className="h-8 pl-8 text-sm"
                      placeholder={t("searchPlaceholder")}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Folder picker mode: current path display */}
              {mode === "folder" && (
                <div className="px-3 py-2 border-b flex items-center gap-2 text-sm">
                  <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="text-muted-foreground">{t("selectedFolder")}:</span>
                  <span className="font-mono font-medium truncate">
                    {currentPath || "/"}
                  </span>
                </div>
              )}

              <ScrollArea className="flex-1">
                <div className="p-2 space-y-0.5">
                  {/* Sub-folders (visible in file mode for navigation) */}
                  {mode === "file" &&
                    subFolders.map((sf) => (
                      <button
                        key={sf.path}
                        className="flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent transition-colors"
                        onClick={() => { setCurrentPath(sf.path); setSelected(null); }}
                      >
                        <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                        <span className="truncate">{sf.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{t("folder")}</span>
                      </button>
                    ))}

                  {/* Files */}
                  {mode === "file" && filesInFolder.length === 0 && subFolders.length === 0 && (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                      {t("empty")}
                    </div>
                  )}
                  {mode === "file" &&
                    filesInFolder.map((asset) => {
                      const isSelected = selected?.key === asset.key;
                      return (
                        <button
                          key={asset.key}
                          className={cn(
                            "flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                            "hover:bg-accent",
                            isSelected && "bg-primary/10 ring-1 ring-primary/30"
                          )}
                          onClick={() => setSelected(isSelected ? null : asset)}
                          onDoubleClick={() => {
                            setSelected(asset);
                            onSelect(asset.key, asset.name);
                            onClose();
                          }}
                        >
                          {getFileIcon(asset.type)}
                          <span className="flex-1 truncate text-left">{asset.name}</span>
                          <Badge variant="outline" className="text-[10px] px-1 py-0 shrink-0">
                            {asset.type}
                          </Badge>
                        </button>
                      );
                    })}

                  {/* Folder mode: show sub-folders for navigation */}
                  {mode === "folder" && subFolders.length === 0 && (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                      {t("noSubfolders")}
                    </div>
                  )}
                  {mode === "folder" &&
                    subFolders.map((sf) => (
                      <button
                        key={sf.path}
                        className="flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent transition-colors"
                        onClick={() => setCurrentPath(sf.path)}
                      >
                        <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                        <span className="truncate">{sf.name}</span>
                      </button>
                    ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        <DialogFooter className="px-5 py-3 border-t">
          <div className="flex items-center gap-3 w-full">
            {mode === "file" && selected && (
              <span className="flex-1 text-xs text-muted-foreground truncate">
                {t("selected")}: <span className="font-medium text-foreground">{selected.name}</span>
              </span>
            )}
            {mode === "folder" && (
              <span className="flex-1 text-xs text-muted-foreground truncate">
                {t("selectedFolder")}: <span className="font-medium font-mono text-foreground">{currentPath || "/"}</span>
              </span>
            )}
            <Button variant="outline" size="sm" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button size="sm" disabled={!canConfirm} onClick={handleConfirm}>
              {t("confirm")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
