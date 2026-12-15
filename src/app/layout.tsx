import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { ToastProvider } from "@/components/ui/Toast";
import { validateClientEnv } from "@/lib/env";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

function resolveMetadataBase(): URL {
  const clientEnv = validateClientEnv();
  if (clientEnv.ok) {
    return new URL(clientEnv.data.NEXT_PUBLIC_SITE_URL);
  }
  return new URL("http://localhost:3001");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "NEXORA AI — Your Intelligence. Your Advantage.",
    template: "%s | NEXORA AI",
  },
  description:
    "All-in-one cinematic AI coaching platform with 10 specialized coaches across career, engineering, culinary, fitness, learning, and strategy.",
  applicationName: "NEXORA AI",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NEXORA AI",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ai-coach-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={plusJakartaSans.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ToastProvider>
          <Navbar />
          <main className="flex flex-1 flex-col">{children}</main>
        </ToastProvider>
      </body>
    </html>
  );
}
