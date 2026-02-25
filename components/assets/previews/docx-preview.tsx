
"use client";

import React, { useEffect, useState, useRef } from 'react';
import { renderAsync } from "docx-preview";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { assetService } from "@/app/api/assetService";

interface DocxPreviewProps {
  url: string;
}

export default function DocxPreview({ url }: DocxPreviewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const arrayBuffer = await assetService.downloadArrayBuffer(url);
        setData(arrayBuffer);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (url) {
      fetchData();
    }
  }, [url]);

  useEffect(() => {
    if (containerRef.current && data) {
        // Clear previous content
        containerRef.current.innerHTML = "";
        renderAsync(data, containerRef.current, containerRef.current, { inWrapper: false, ignoreWidth: false })
            .catch(console.error);
    }
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading document...</span>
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
    <div 
        className="bg-white p-8 overflow-auto max-h-[800px] border rounded-lg docx-container text-black"
        ref={containerRef}
    />
  );
}
