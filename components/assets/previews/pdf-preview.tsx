
import React from 'react';

interface PdfPreviewProps {
  url: string;
}

export default function PdfPreview({ url }: PdfPreviewProps) {
  return (
    <div className="h-[800px] w-full bg-gray-100 rounded-lg overflow-hidden">
      <iframe src={url} className="w-full h-full" title="PDF Preview" />
    </div>
  );
}
