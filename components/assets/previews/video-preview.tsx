
"use client";

import React, { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface VideoPreviewProps {
  url: string;
  extension: string;
}

const VideoPlayer = ({ options }: { options: any }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<any>(null);

    // Initial setup
    useEffect(() => {
        if (!playerRef.current && containerRef.current) {
            const videoElement = document.createElement("video-js");
            videoElement.classList.add('vjs-big-play-centered');
            
            containerRef.current.appendChild(videoElement);
            
            playerRef.current = videojs(videoElement, options, () => {
                // Player Ready
            });
        }
    }, []); // Only run once on mount

    // Handle options updates
    useEffect(() => {
        const player = playerRef.current;
        if (player) {
             if (options.sources) {
                 player.src(options.sources);
             }
        }
    }, [options]); // Run when options change

    // Cleanup
    useEffect(() => {
        const player = playerRef.current;
        return () => {
            if (player && !player.isDisposed()) {
                player.dispose();
                playerRef.current = null;
            }
        };
    }, []);

    return (
        <div ref={containerRef} className="w-full h-full" />
    );
};

export default function VideoPreview({ url, extension }: VideoPreviewProps) {
  // AVI check
  if (extension === 'avi') {
    return (
       <div className="flex flex-col items-center justify-center p-8 text-center space-y-4">
           <Alert variant="default" className="max-w-md">
               <AlertCircle className="h-4 w-4" />
               <AlertTitle>AVI Format Support</AlertTitle>
               <AlertDescription>
                   AVI files may not play directly in all browsers. If it doesn't play, please download the file.
               </AlertDescription>
           </Alert>
           <div className="w-full max-w-4xl bg-black rounded-lg overflow-hidden">
               <VideoPlayer
                   options={{
                       autoplay: false,
                       controls: true,
                       responsive: true,
                       fluid: true,
                       sources: [{
                           src: url,
                           type: 'video/x-msvideo'
                       }]
                   }}
               />
           </div>
       </div>
    );
  }
  return (
   <div className="flex justify-center bg-black/5 p-4 rounded-lg">
      <div className="w-full max-w-4xl bg-black rounded-lg overflow-hidden shadow-xl">
         <VideoPlayer
             options={{
                 autoplay: false,
                 controls: true,
                 responsive: true,
                 fluid: true,
                 sources: [{
                     src: url,
                     type: extension === 'mov' ? 'video/quicktime' : `video/${extension}`
                 }]
             }}
         />
      </div>
   </div>
 );
}
