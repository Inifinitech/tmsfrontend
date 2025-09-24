// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/auth";
import { LMSProvider } from "./context/lmscontext";
import SplashWrapper from "@/components/splashwrapper";

export const metadata: Metadata = {
  title: "Newark TMS",
  description: "Newark Frontiers Knowledge Based System",
  icons: {
    icon: "/newark-svg.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning={true}>
        <AuthProvider>
          <LMSProvider>
            <SplashWrapper>
              <Toaster position="top-right" />
              {children}
            </SplashWrapper>
          </LMSProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
