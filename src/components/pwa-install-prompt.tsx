'use client';

import { X } from 'lucide-react';
import React, { useState, useEffect } from 'react';

declare global {
  interface Window {
    deferredPrompt: Event;
  }
}

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  useEffect(() => {
    const hasDismissed = localStorage.getItem('pwaInstallPromptDismissed');
    
    if (!hasDismissed) {
      const timer = setTimeout(() => {
        setShowInstallPrompt(true);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', handler);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeinstallprompt', handler);
      }
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      if (window && 'getInstalledRelatedApps' in navigator) {
        try {
          const relatedApps = await (navigator as any).getInstalledRelatedApps();
          if (relatedApps.length > 0) {
            setShowInstallPrompt(false);
            localStorage.setItem('pwaInstalled', 'true');
            return;
          }
        } catch (err) {
          // Could not check installed apps
        }
      }
      
      alert('To install this app, use your browser\'s menu to add it to your home screen.');
      setShowInstallPrompt(false);
      return;
    }

    (deferredPrompt as any).prompt();
    
    const { outcome } = await (deferredPrompt as any).userChoice;

    if (outcome === 'accepted') {
      localStorage.setItem('pwaInstalled', 'true');
    } else {
      localStorage.setItem('pwaInstallPromptDismissed', 'true');
    }

    setDeferredPrompt(null);
    setShowInstallPrompt(false);
  };

  const handleClosePrompt = () => {
    localStorage.setItem('pwaInstallPromptDismissed', 'true');
    setShowInstallPrompt(false);
  };

  const isMobile = () => {
    if (typeof navigator !== 'undefined') {
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
    return false;
  };

  if (typeof window === 'undefined') {
    return null;
  }

  const isPWAStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const hasInstalled = localStorage.getItem('pwaInstalled') === 'true';
  
  if (isPWAStandalone || hasInstalled) {
    return null;
  }

  if (!isMobile() && !showInstallPrompt) {
    return null;
  }

  return showInstallPrompt ? (
    <div className="fixed bottom-4 left-4 right-4 z-50 bg-white p-4 rounded-lg shadow-lg border border-gray-200 max-w-sm mx-auto">
      <div className="relative">
        <button
          onClick={handleClosePrompt}
          className="absolute -top-2 -right-2 bg-gray-100 text-gray-600 rounded-full p-1 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 w-6 h-6 flex items-center justify-center z-50 transition-all duration-200"
          aria-label="Close"
        >
          <X className='w-4 h-4'/>
        </button>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">Install Newark TMS</h3>
            <p className="text-sm text-gray-600">Add to your home screen for better experience</p>
          </div>
          <button
            onClick={handleInstallClick}
            className="ml-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Install
          </button>
        </div>
      </div>
    </div>
  ) : null;
};

export default PWAInstallPrompt;
