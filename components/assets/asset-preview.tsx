
"use client";

import { useEffect, useState } from "react";
import { Loader2, Download, AlertCircle } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import ImagePreview from "./previews/image-preview";
import AudioPreview from "./previews/audio-preview";
import VideoPreview from "./previews/video-preview";
import PdfPreview from "./previews/pdf-preview";
import DocxPreview from "./previews/docx-preview";
import SpreadsheetPreview from "./previews/spreadsheet-preview";
import TextPreview from "./previews/text-preview";
import UnsupportedPreview from "./previews/unsupported-preview";
import HtmlPreview from "./previews/html-preview";
import { assetService } from "@/app/api/assetService";

interface Asset {
  key: string;
  name: string;
  url: string;
  type: string;
  size: number;
}

export default function AssetPreview({ assetKey }: { assetKey: string }) {
  const { data: session } = useSession();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAsset = async () => {
      try {
        setLoading(true);
        const backendToken = (session as any)?.backendToken;
        const data = await assetService.getAssetDetail(assetKey, backendToken);
        if (!data) throw new Error("Asset not found");
        setAsset(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (assetKey) {
      fetchAsset();
    }
  }, [assetKey, session]);

  const getFullUrl = (url: string) => assetService.buildAssetUrl(url);

  const renderContent = () => {
    if (!asset) return null;
    const extension = asset.key.split('.').pop()?.toLowerCase() || '';
    const assetUrl = getFullUrl(asset.url);

    // 1. Images
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) {
      return <ImagePreview url={assetUrl} name={asset.name} />;
    }

    // 2. Audio
    if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'].includes(extension)) {
      return <AudioPreview url={assetUrl} />;
    }

    // 3. Video
    if (['mp4', 'webm', 'avi', 'mov', 'mkv', 'm4v'].includes(extension)) {
       return <VideoPreview url={assetUrl} extension={extension} />;
    }

    // 4. PDF
    if (extension === 'pdf') {
      return <PdfPreview url={assetUrl} />;
    }

    // 5. DOCX
    if (extension === 'docx') {
      return <DocxPreview url={assetUrl} />;
    }

    // 6. Spreadsheet (CSV, XLSX, XLS)
    if (['csv', 'xlsx', 'xls'].includes(extension)) {
      return <SpreadsheetPreview url={assetUrl} extension={extension} />;
    }

    // 7. Text / Code / JSON / SRT
    if (['json', 'srt', 'txt', 'md'].includes(extension)) {
        return <TextPreview url={assetUrl} />;
    }

    // 8. HTML
    if (['html', 'htm'].includes(extension)) {
      return <HtmlPreview url={assetUrl} name={asset.name} />;
    }

    return <UnsupportedPreview url={assetUrl} />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading preview...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b">
                <CardTitle className="text-xl font-bold truncate pr-4">{asset?.name}</CardTitle>
                <Button size="sm" onClick={() => window.open(getFullUrl(asset?.url || ''), '_blank')}>
                    <Download className="mr-2 h-4 w-4" />
                    Download
                </Button>
            </CardHeader>
            <CardContent className="p-6">
                {renderContent()}
            </CardContent>
        </Card>
    </div>
  );
}
