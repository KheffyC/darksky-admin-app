import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/contexts/ToastContext";
import { ConfirmProvider } from "@/contexts/ConfirmContext";
import { ToastContainer } from "@/components/ToastContainer";
import { auth } from "@/lib/auth";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import { DatePickerOnClick } from "@/components/DatePickerOnClick";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DarkSky Admin",
  description: "Administrative dashboard for DarkSky Percussion members, payments, and operations",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  const session = await auth()
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning={true}
      >
        <SessionProviderWrapper session={session}>
          <ToastProvider>
            <ConfirmProvider>
              {children}
              <ToastContainer />
              <DatePickerOnClick />
            </ConfirmProvider>
          </ToastProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
