"use client";

import React, { useState, useEffect } from "react";
import ResumePlusPlus from "./resume++";
import { Loader2 } from "lucide-react";

export default function Resume() {
  const [isIframeLoaded, setIsIframeLoaded] = useState(false);
  const [iframeError, setIframeError] = useState(false);

  const id = "17BKQrfpLi5IcTNLteQFf-x9ryXTra822";
  const preview = `https://drive.google.com/file/d/${id}/preview`;

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isIframeLoaded) {
        setIframeError(true);
      }
    }, 10000); // 10 seconds timeout

    return () => clearTimeout(timer);
  }, [isIframeLoaded]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col items-center space-y-6">
        <div className="w-full max-w-3xl">
          <div className="relative w-full" style={{ paddingTop: "141.4%" }}>
            {!isIframeLoaded && !iframeError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
              </div>
            )}
            {iframeError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-red-500">
                Failed to load resume preview. Please try again later.
              </div>
            )}
            <iframe
              title="resume"
              className={`absolute top-0 left-0 h-full w-full border-none ${isIframeLoaded ? "opacity-100" : "opacity-0"}`}
              src={preview}
              onLoad={() => setIsIframeLoaded(true)}
              onError={() => setIframeError(true)}
            />
          </div>

          <div className="mt-10">
            <ResumePlusPlus />
          </div>
        </div>
      </div>
    </div>
  );
}
