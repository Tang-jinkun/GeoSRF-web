
import React from 'react';
import AudioPlayer from 'react-h5-audio-player';
import 'react-h5-audio-player/lib/styles.css';

interface AudioPreviewProps {
  url: string;
}

export default function AudioPreview({ url }: AudioPreviewProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-muted/20 rounded-lg">
      <div className="w-full max-w-2xl bg-white shadow-lg rounded-xl overflow-hidden">
        <div className="bg-primary/5 p-6 border-b flex items-center justify-center">
          <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-4xl">🎵</span>
          </div>
        </div>
        <div className="p-4">
          <AudioPlayer
            autoPlay={false}
            src={url}
            showJumpControls={true}
            customAdditionalControls={[]}
            layout="stacked-reverse"
            style={{ boxShadow: 'none' }}
          />
        </div>
      </div>
    </div>
  );
}
