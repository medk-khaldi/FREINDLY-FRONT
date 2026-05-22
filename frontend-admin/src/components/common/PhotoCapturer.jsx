import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';

/**
 * PhotoCapturer — Modal avec caméra pour prendre une photo d'un produit
 */
const PhotoCapturer = ({ isOpen, onClose, onCapture, title = 'Prendre une photo' }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  
  const [status, setStatus] = useState('idle'); // idle | streaming | error
  const [errorMsg, setErrorMsg] = useState('');
  const [cameras, setCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async (cameraId = null) => {
    stopCamera();
    setStatus('idle');
    setErrorMsg('');

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setCameras(videoDevices);

      if (videoDevices.length > 0 && !cameraId && !selectedCamera) {
        // Chercher une caméra arrière par défaut
        const backCamera = videoDevices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('arrière'));
        cameraId = backCamera ? backCamera.deviceId : videoDevices[videoDevices.length - 1].deviceId;
        setSelectedCamera(cameraId);
      }

      const constraints = {
        video: {
          deviceId: cameraId ? { exact: cameraId } : undefined,
          facingMode: cameraId ? undefined : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStatus('streaming');
      }
    } catch (err) {
      console.error('Camera start error:', err);
      setStatus('error');
      if (err.name === 'NotAllowedError') {
        setErrorMsg('Accès à la caméra refusé. Veuillez autoriser l\'accès.');
      } else {
        setErrorMsg('Erreur lors du démarrage de la caméra.');
      }
    }
  }, [selectedCamera, stopCamera]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        startCamera();
      }, 300);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    }
  }, [isOpen, startCamera, stopCamera]);

  const handleSwitchCamera = async () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex(c => c.deviceId === selectedCamera);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCamera = cameras[nextIndex];
    setSelectedCamera(nextCamera.deviceId);
    await startCamera(nextCamera.deviceId);
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Garder le ratio d'aspect original de la vidéo
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convertir en Blob pour simuler un fichier
    canvas.toBlob((blob) => {
      const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
      onCapture(file);
      onClose();
    }, 'image/jpeg', 0.9);
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-600/20 rounded-xl border border-green-500/30">
              <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-white font-bold text-sm">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Viewfinder */}
        <div className="relative bg-black aspect-video overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {status === 'error' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 p-6 bg-gray-900">
              <p className="text-red-300 text-sm text-center">{errorMsg}</p>
              <button
                onClick={() => startCamera()}
                className="px-6 py-2.5 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all"
              >
                Réessayer
              </button>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="px-5 py-6 bg-gray-900 flex items-center justify-center gap-8 border-t border-white/5">
          {cameras.length > 1 && (
            <button
              onClick={handleSwitchCamera}
              className="p-3 bg-white/5 hover:bg-white/10 text-gray-300 rounded-full transition-all border border-white/5"
              title="Changer de caméra"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}

          <button
            onClick={handleCapture}
            disabled={status !== 'streaming'}
            className="w-16 h-16 bg-white rounded-full border-4 border-gray-400 flex items-center justify-center shadow-2xl active:scale-90 transition-all disabled:opacity-50 disabled:active:scale-100"
          >
            <div className="w-12 h-12 bg-white rounded-full border-2 border-gray-900" />
          </button>

          <div className={cameras.length > 1 ? "w-12" : "hidden"} />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PhotoCapturer;
