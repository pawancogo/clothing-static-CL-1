import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteDataProvider } from "@/contexts/site-data-context";
import { SubscriptionGuard } from "@/components/subscription-guard";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { PerformanceErrorSuppress } from "@/components/performance-error-suppress";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Indian Clothing Store",
  description: "Traditional & Modern Indian Clothing - Kurta, Kurti, Saree, Shirts & Pants",
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen bg-white text-gray-900`}
        suppressHydrationWarning
      >
        <ThemeProvider>
          <AuthProvider>
            <SiteDataProvider>
              <SubscriptionGuard>
                <PerformanceErrorSuppress />
                <SiteHeader />
                {children}
                <Toaster />
              </SubscriptionGuard>
            </SiteDataProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
