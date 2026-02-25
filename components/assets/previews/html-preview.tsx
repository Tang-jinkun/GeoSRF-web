"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, ExternalLink, Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HtmlPreviewProps {
  url: string;
  name?: string;
}

type ViewportMode = "desktop" | "mobile";

export default function HtmlPreview({ url, name }: HtmlPreviewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Re-show loader whenever URL changes
  useEffect(() => {
    setLoading(true);
    setError(false);
  }, [url]);

  const handleLoad = () => setLoading(false);
  const handleError = () => {
    setLoading(false);
    setError(true);
  };

  const iframeWidth = viewport === "mobile" ? "390px" : "100%";

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2 justify-between">
        <div className="flex items-center gap-1 rounded-md border overflow-hidden">
          <Button
            variant={viewport === "desktop" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 w-8 p-0 rounded-none border-0"
            title="Desktop view"
            onClick={() => setViewport("desktop")}
          >
            <Monitor className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={viewport === "mobile" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 w-8 p-0 rounded-none border-0"
            title="Mobile view (390px)"
            onClick={() => setViewport("mobile")}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => window.open(url, "_blank")}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open in new tab
        </Button>
      </div>

      {/* Preview frame */}
      <div
        className={
          "relative border rounded-lg overflow-hidden bg-white " +
          (viewport === "mobile" ? "flex justify-center bg-muted/20 py-4" : "")
        }
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {error ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
            Failed to load HTML preview.{" "}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 underline text-primary"
            >
              Open directly
            </a>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            src={url}
            title={name ?? "HTML Preview"}
            onLoad={handleLoad}
            onError={handleError}
            style={{ width: iframeWidth, height: "70vh", border: "none", display: "block" }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        )}
      </div>
    </div>
  );
}
