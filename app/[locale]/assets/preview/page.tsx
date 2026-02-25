"use client";

import { useSearchParams } from "next/navigation";
import AssetPreview from "@/components/assets/asset-preview";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "@/i18n/routing";

export default function PreviewPage() {
  const searchParams = useSearchParams();
  const key = searchParams.get("key");
  const router = useRouter();

  if (!key) {
    return (
        <div className="flex flex-col items-center justify-center h-full p-8">
            <h1 className="text-xl font-bold mb-4">No asset key provided</h1>
            <Button onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
            </Button>
        </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">File Preview</h1>
      </div>
      <AssetPreview assetKey={key} />
    </div>
  );
}
