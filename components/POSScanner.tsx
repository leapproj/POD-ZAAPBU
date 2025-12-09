import React, { useEffect, useRef, useState } from 'react';

interface POSScannerProps {
  onScanSuccess: (token: string) => void;
  onCancel: () => void;
}

// Declare jsQR from global scope (loaded via index.html)
declare const jsQR: any;

export const POSScanner: React.FC<POSScannerProps> = ({ onScanSuccess, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<number>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const scan = () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          const context = canvas.getContext('2d');
          if (context) {
            // Draw video frame to canvas
            canvas.height = videoRef.current.videoHeight;
            canvas.width = videoRef.current.videoWidth;
            context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            
            // Extract image data
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            
            // Decode using jsQR
            if (typeof jsQR !== 'undefined') {
                const code = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: "dontInvert",
                });
                
                if (code && code.data && code.data.length > 0) {
                    onScanSuccess(code.data);
                    return; // Stop scanning loop on success
                }
            }
          }
        }
      }
      // Continue loop
      requestRef.current = requestAnimationFrame(scan);
    };

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Required for iOS Safari to prevent fullscreen
          videoRef.current.setAttribute("playsinline", "true"); 
          await videoRef.current.play();
          requestRef.current = requestAnimationFrame(scan);
        }
      } catch (err) {
        console.error("Camera error:", err);
        setError("Unable to access camera. Please ensure you have granted camera permissions.");
      }
    };

    startCamera();

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center overflow-hidden">
      <div className="relative w-full h-full bg-black">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full text-white p-4 text-center space-y-4">
            <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <p>{error}</p>
            <button 
                onClick={onCancel}
                className="px-6 py-2 bg-white text-gray-900 rounded-lg font-bold hover:bg-gray-100"
            >
                Close Scanner
            </button>
          </div>
        ) : (
          <>
            <video 
              ref={videoRef} 
              playsInline 
              muted 
              className="w-full h-full object-cover"
            />
            {/* Hidden canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Overlay UI */}
            <div className="absolute inset-0 flex flex-col items-center justify-between pointer-events-none">
                
                {/* Header / Back Button */}
                <div className="w-full flex justify-start pointer-events-auto p-6 pt-8">
                     <button 
                        onClick={onCancel}
                        className="bg-black/50 text-white py-2 pr-4 pl-3 rounded-full backdrop-blur-md hover:bg-black/70 transition-colors flex items-center gap-2"
                     >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        <span className="text-sm font-medium">Back to Dashboard</span>
                     </button>
                </div>

                {/* Scanner Frame with Dimming Effect */}
                <div className="relative flex items-center justify-center">
                    {/* The green frame */}
                    <div className="w-72 h-72 border-2 border-green-500 rounded-3xl relative animate-pulse z-10 box-content">
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-500 rounded-tl-2xl -mt-1 -ml-1"></div>
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-500 rounded-tr-2xl -mt-1 -mr-1"></div>
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-500 rounded-bl-2xl -mb-1 -ml-1"></div>
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-500 rounded-br-2xl -mb-1 -mr-1"></div>
                    </div>
                    
                    {/* Dimmed background using a massive shadow */}
                    <div className="absolute inset-0 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] rounded-3xl"></div>
                </div>

                {/* Footer Instructions */}
                <div className="p-8 w-full flex justify-center pb-12">
                     <div className="bg-black/60 backdrop-blur-md px-6 py-3 rounded-full text-white text-sm font-medium flex items-center gap-2">
                        <svg className="w-5 h-5 text-green-400 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        <span>Point camera at customer QR code</span>
                    </div>
                </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};