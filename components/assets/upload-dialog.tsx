"use client";

import { useState, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Upload, X, FileIcon, CheckCircle2, CloudUpload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { assetService } from "@/app/api/assetService";

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

export function AssetUploadDialog({ onUploadSuccess, targetFolder }: { onUploadSuccess?: () => void; targetFolder?: string }) {
  const t = useTranslations("Assets");
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "uploading" | "complete" | "error">("idle");
  const abortControllerRef = useRef<AbortController | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setStatus("idle");
      setProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: status === "uploading"
  });

  const handleUpload = async () => {
    if (!file) return;

    setStatus("uploading");
    setProgress(0);
    abortControllerRef.current = new AbortController();

    try {
      // 1. Initialize Upload
      const backendToken = (session as any)?.backendToken;
      if (!backendToken) {
        throw new Error("Authentication token not found");
      }
      const { uploadId, key } = await assetService.initUpload(
        file.name,
        file.type,
        backendToken,
        targetFolder ?? ""
      );

      // 2. Upload Chunks
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const parts: { ETag: string; PartNumber: number }[] = [];

      for (let i = 0; i < totalChunks; i++) {
        if (abortControllerRef.current?.signal.aborted) {
            throw new Error("Upload aborted");
        }

        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const partData = await assetService.uploadChunk(
          uploadId,
          key,
          i + 1,
          chunk,
          backendToken,
          abortControllerRef.current?.signal
        );
        parts.push(partData);

        setProgress(Math.round(((i + 1) / totalChunks) * 100));
      }

      // 3. Complete Upload
      await assetService.completeUpload(uploadId, key, parts, backendToken);

      setStatus("complete");
      toast.success(t('completed'));
      if (onUploadSuccess) onUploadSuccess();
      setTimeout(() => {
        setOpen(false);
        setFile(null);
        setProgress(0);
        setStatus("idle");
      }, 2000);
    } catch (error: any) {
      if (error.name === 'AbortError') {
          toast.info("Upload cancelled");
          setStatus("idle");
      } else {
          console.error(error);
          setStatus("error");
          toast.error(t('error') + ": " + error.message);
      }
    }
  };

  const cancelUpload = () => {
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
      }
      setFile(null);
      setStatus("idle");
      setProgress(0);
  }

  return (
    <Dialog open={open} onOpenChange={(val) => {
        if (!val && status === "uploading") return;
        setOpen(val);
    }}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Upload className="mr-2 h-4 w-4" />
          {t('uploadTitle')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('uploadTitle')}</DialogTitle>
          <DialogDescription>
            {t('uploadDescription')}
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
            {!file ? (
                <div 
                    {...getRootProps()} 
                    className={cn(
                        "border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors hover:bg-muted/50",
                        isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25",
                        status === "uploading" && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <CloudUpload className="h-10 w-10 mb-2" />
                        <p className="text-sm font-medium">{t('dragDropText')}</p>
                        <p className="text-xs text-muted-foreground/70">{t('supportedFormats')}</p>
                         <p className="text-xs text-muted-foreground/70">{t('maxSize')}</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                                <FileIcon className="h-5 w-5 text-primary" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium truncate max-w-[250px]">{file.name}</p>
                                <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                        </div>
                        {status === "idle" && (
                            <Button variant="ghost" size="icon" onClick={() => setFile(null)} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    {(status === "uploading" || status === "complete" || status === "error") && (
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-medium">
                                <span>
                                    {status === "uploading" && t('uploading')}
                                    {status === "complete" && t('completed')}
                                    {status === "error" && t('error')}
                                </span>
                                <span>{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                        </div>
                    )}
                </div>
            )}
        </div>

        <DialogFooter>
             {status === "uploading" ? (
                <Button variant="destructive" onClick={cancelUpload}>{t('cancel')}</Button>
             ) : (
                 <div className="flex gap-2 justify-end w-full">
                     <Button variant="outline" onClick={() => setOpen(false)} disabled={status === "complete"}>{t('cancel')}</Button>
                     <Button onClick={handleUpload} disabled={!file || status === "complete"}>
                        {status === "complete" ? (
                            <>
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                {t('done')}
                            </>
                        ) : (
                            <>
                                <Upload className="mr-2 h-4 w-4" />
                                {t('upload')}
                            </>
                        )}
                     </Button>
                 </div>
             )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
