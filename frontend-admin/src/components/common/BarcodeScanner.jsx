import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

/**
 * BarcodeScanner — Modal avec caméra pour scanner des codes barres (EAN-13, QR Code, etc.)
 * Utilisant html5-qrcode pour une meilleure compatibilité Webpack/CRA.
 * 
 * Props:
 *   isOpen     {boolean}  — contrôle l'affichage
 *   onClose    {function} — callback fermeture
 *   onDetected {function} — callback quand un code est détecté (reçoit le code string)
 *   title      {string}   — titre affiché en haut du modal
 */
const BarcodeScanner = ({ isOpen, onClose, onDetected, title = 'Scanner le code à barres' }) => {
  const scannerRef = useRef(null);
  const containerId = 'barcode-scanner-container';
  
  const [status, setStatus] = useState('idle'); // idle | scanning | detected | error
  const [errorMsg, setErrorMsg] = useState('');
  const [detectedCode, setDetectedCode] = useState('');
  const [cameras, setCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Stopper proprement le lecteur
  const stopScanner = useCallback(async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.warn('Error stopping scanner:', err);
      }
    }
  }, []);

  const lastDetectedCode = useRef('');
  const detectionCount = useRef(0);

  // Démarrer le scan
  const startScanner = useCallback(async (cameraId = null) => {
    // S'assurer que le container existe dans le DOM
    const container = document.getElementById(containerId);
    if (!container) return;

    await stopScanner();
    setStatus('scanning');
    setDetectedCode('');
    setErrorMsg('');
    lastDetectedCode.current = '';
    detectionCount.current = 0;

    try {
      // Lister les caméras si pas encore fait
      if (cameras.length === 0) {
        const devices = await Html5Qrcode.getCameras();
        setCameras(devices);
        if (devices.length > 0 && !cameraId && !selectedCamera) {
          cameraId = devices[devices.length - 1].id; // Back camera par défaut
          setSelectedCamera(cameraId);
        }
      }

      const targetCameraId = cameraId || selectedCamera;
      
      const html5QrCode = new Html5Qrcode(containerId);
      scannerRef.current = html5QrCode;

      const config = {
        fps: 20,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const width = Math.min(viewfinderWidth * 0.8, 280);
          const height = Math.min(viewfinderHeight * 0.6, 180);
          return { width, height };
        },
        rememberLastUsedCamera: true,
        formatsToSupport: [ 
          Html5QrcodeSupportedFormats.EAN_13, 
          Html5QrcodeSupportedFormats.EAN_8, 
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.CODE_93
        ]
      };

      // Configuration adaptative pour le démarrage avec haute résolution
      const cameraIdentifier = targetCameraId ? { deviceId: targetCameraId } : { 
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      };

      await html5QrCode.start(
        cameraIdentifier,
        config,
        (decodedText) => {
          // Validation minimale (plus de double vérification ni de checksum strict)
          if (!decodedText || decodedText.length < 3) return;
          
          setDetectedCode(decodedText);
          setStatus('detected');
          setIsAnimating(true);
          
          // Feedback et fermeture rapide
          setTimeout(async () => {
            await stopScanner();
            onDetected(decodedText);
            onClose();
          }, 400);
        },
        (errorMessage) => {
          // Ignorer
        }
      );
    } catch (err) {
      console.error('Scanner start error:', err);
      setStatus('error');
      if (err.toString().includes('NotAllowedError')) {
        setErrorMsg('Accès à la caméra refusé. Veuillez autoriser l\'accès.');
      } else {
        setErrorMsg('Erreur lors du démarrage de la caméra.');
      }
    }
  }, [cameras, selectedCamera, stopScanner, onDetected, onClose]);

  // Lancer/arrêter selon isOpen
  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setDetectedCode('');
      setErrorMsg('');
      setIsAnimating(false);
      
      // Laisser le temps au modal de s'ouvrir et au container d'apparaître
      const timer = setTimeout(() => {
        startScanner();
      }, 300);
      
      return () => {
        clearTimeout(timer);
        stopScanner();
      };
    }
  }, [isOpen, startScanner, stopScanner]);

  const handleSwitchCamera = async () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex(c => c.id === selectedCamera);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCamera = cameras[nextIndex];
    setSelectedCamera(nextCamera.id);
    await startScanner(nextCamera.id);
  };

  const handleClose = async () => {
    await stopScanner();
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/20 rounded-xl border border-indigo-500/30">
              <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">{title}</h3>
              <p className="text-gray-400 text-xs text-balance">Pointez la caméra vers le code (EAN-13, QR...)</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Viewfinder Container */}
        <div className="relative bg-black aspect-[4/3] overflow-hidden">
          {/* Container pour html5-qrcode */}
          <div id={containerId} className="w-full h-full" />

          {/* Overlay visuel (Ligne laser + Coins) */}
          {status === 'scanning' && (
            <div className="absolute inset-0 pointer-events-none z-10">
               {/* Zone de scan centrée */}
               <div className="absolute inset-0 flex items-center justify-center">
                  <div className={`relative w-[280px] h-[180px] border-2 border-transparent ${isAnimating ? 'scale-105' : ''} transition-transform duration-300`}>
                    {/* Corners */}
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-indigo-400 rounded-tl-sm" />
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-indigo-400 rounded-tr-sm" />
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-indigo-400 rounded-bl-sm" />
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-indigo-400 rounded-br-sm" />
                    
                    {/* Laser line animée */}
                    <div className="absolute left-1 right-1 h-0.5 bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)] animate-scan-slow top-0" 
                         style={{ 
                           animation: 'scan-move 2s infinite linear' 
                         }} 
                    />
                  </div>
               </div>
            </div>
          )}

          {/* Indicateur de détection réussie */}
          {status === 'detected' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-green-500/20 backdrop-blur-[2px]">
              <div className="bg-green-500 rounded-full p-4 shadow-xl shadow-green-500/50 animate-bounce">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          )}

          {/* Erreurs de caméra */}
          {status === 'error' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 p-6 bg-gray-900">
              <div className="p-4 bg-red-500/20 rounded-full border border-red-500/30">
                <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <p className="text-red-300 text-sm text-center font-medium leading-relaxed">{errorMsg}</p>
              <button
                onClick={() => startScanner()}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg active:scale-95"
              >
                Réessayer la caméra
              </button>
            </div>
          )}
        </div>

        {/* Footer info/controls */}
        <div className="px-5 py-4 bg-gray-900 flex items-center justify-between gap-3 border-t border-white/5">
          <div className="flex items-center gap-2">
            {status === 'scanning' && (
              <span className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
                </span>
                <span className="text-gray-400 text-[10px] uppercase tracking-wider font-bold">Scanning...</span>
              </span>
            )}
            {status === 'detected' && (
              <span className="text-green-400 text-xs font-bold truncate max-w-[200px]">
                OK : {detectedCode}
              </span>
            )}
          </div>

          {cameras.length > 1 && status !== 'error' && (
            <button
              onClick={handleSwitchCamera}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 rounded-lg text-xs font-bold transition-all border border-white/5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Caméra
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes scan-move {
          0% { top: 0%; opacity: 0.2; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { top: 100%; opacity: 0.2; }
        }
        /* Masquer le label par défaut de html5-qrcode */
        #barcode-scanner-container div:nth-child(2) {
          display: none !important;
        }
        #barcode-scanner-container video {
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
          border-radius: 0px !important;
          filter: contrast(1.1) brightness(1.1);
        }
      `}</style>
    </div>,
    document.body
  );
};

export default BarcodeScanner;
