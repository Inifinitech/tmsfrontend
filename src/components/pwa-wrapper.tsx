'use client';

import { useEffect } from 'react';
import PWAInstallPrompt from './pwa-install-prompt';

export default function PWAWrapper({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('Service Worker registered successfully:', registration);
        })
        .catch((error) => {
          console.log('Service Worker registration failed:', error);
        });
    }

    const handleAppInstalled = () => {
      console.log('PWA was installed');
      localStorage.setItem('pwaInstalled', 'true');
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  return (
    <>
      {children}
      <PWAInstallPrompt />
    </>
  );
}
