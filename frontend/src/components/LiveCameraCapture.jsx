import { useEffect, useRef, useState } from 'react';
import { Camera, RotateCcw, CheckCircle2, Smartphone } from 'lucide-react';

/**
 * Live selfie capture using mobile/laptop webcam (getUserMedia),
 * with native mobile camera input fallback (`capture="user"`).
 */
export default function LiveCameraCapture({ value, onChange, label = 'Live Photo (Required)' }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => () => stopCamera(), []);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setError('Could not access camera directly. Use the "Take with Mobile Camera" button below or allow camera permission.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    onChange(dataUrl);
    stopCamera();
  };

  const handleFallbackFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">{label}</span>
        {value && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Captured
          </span>
        )}
      </div>

      {value && !cameraOpen && (
        <div className="relative flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
          <img
            src={value}
            alt="Live captured selfie"
            className="h-44 w-full max-w-[260px] rounded-lg object-cover"
          />
          <button
            type="button"
            onClick={() => {
              onChange('');
              startCamera();
            }}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3 w-3" /> Retake Photo
          </button>
        </div>
      )}

      {cameraOpen && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-orange-200 bg-slate-900 p-2">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-48 w-full max-w-[300px] rounded-lg object-cover"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={capturePhoto}
              className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-orange-600"
            >
              <Camera className="h-3.5 w-3.5" /> Capture Snapshot
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-xl bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!value && !cameraOpen && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={startCamera}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Camera className="h-3.5 w-3.5" /> Open Live Camera
          </button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <Smartphone className="h-3.5 w-3.5" /> Take with Mobile Camera
            <input
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFallbackFile}
              className="hidden"
            />
          </label>
        </div>
      )}

      {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
