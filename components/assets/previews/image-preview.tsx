
import React from 'react';

interface ImagePreviewProps {
  url: string;
  name: string;
}

export default function ImagePreview({ url, name }: ImagePreviewProps) {
  return (
    <div className="flex justify-center bg-black/5 p-4 rounded-lg overflow-auto max-h-[600px]">
      <img src={url} alt={name} className="max-w-full h-auto object-contain" />
    </div>
  );
}
