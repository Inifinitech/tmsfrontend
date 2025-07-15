import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/auth";
import { LMSProvider } from "./context/lmscontext";

// const geistSans = Geist({
//   variable: "--font-geist-sans",
//   subsets: ["latin"],
// });

// const geistMono = Geist_Mono({
//   variable: "--font-geist-mono",
//   subsets: ["latin"],
// });

export const metadata: Metadata = {
  title: "Newark TMS",
  description: "Newark Frontiers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className=""
        suppressHydrationWarning={true}
      >
        <AuthProvider>
          <Toaster position="top-right"/>
          <LMSProvider>
          {children}
          </LMSProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
