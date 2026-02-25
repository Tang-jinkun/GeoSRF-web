
import React from 'react';
import { AlertCircle, Download } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface UnsupportedPreviewProps {
  url: string;
}

export default function UnsupportedPreview({ url }: UnsupportedPreviewProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-muted/30 rounded-lg">
      <AlertCircle className="h-12 w-12 mb-4 opacity-20" />
      <p>Preview not available for this file type.</p>
      <Button variant="outline" className="mt-4" onClick={() => window.open(url, '_blank')}>
        <Download className="mr-2 h-4 w-4" /> Download to View
      </Button>
    </div>
  );
}
