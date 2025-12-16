import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/auth";
import { LMSProvider } from "./context/lmscontext";
import SplashWrapper from "@/components/splashwrapper";
import RatingTriggerWrapper from "@/components/ui/rating-trigger-wrapper";
import PWAWrapper from "@/components/pwa-wrapper";
import InactivityWrapper from "@/components/inactivity-wrapper";

export const metadata: Metadata = {
  title: "Newark TMS",
  description: "Newark Frontiers Knowledge Based System",
  icons: {
    icon: "/newark-svg.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Newark TMS",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#002147',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="TMS" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body suppressHydrationWarning={true}>
        <PWAWrapper>
          <AuthProvider>
            <InactivityWrapper>
              <LMSProvider>
                <SplashWrapper>
                  <RatingTriggerWrapper>
                    <Toaster position="top-right" />
                    {children}
              </RatingTriggerWrapper>
            </SplashWrapper>
          </LMSProvider>
            </InactivityWrapper>
        </AuthProvider>
        </PWAWrapper>
      </body>
    </html>
  );
}
