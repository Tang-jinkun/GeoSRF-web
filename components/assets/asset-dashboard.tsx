"use client";

import { FileExplorer } from "@/components/assets/file-explorer";

export function AssetDashboard({ initialFolder }: { initialFolder?: string }) {
  return <FileExplorer initialFolder={initialFolder} />;
}
