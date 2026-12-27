import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#16448a" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1120" },
  ],
};
import SectorFooter from "./SectorFooter";
import { MotionRoot } from "./Motion";
import SiteHeader from "./SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://psy-stat-lab.vercel.app"),
  applicationName: "СтатЛаб",
  title: "СтатЛаб — статистика для психологов",
  description:
    "Интерактивный тренажёр: выбор статистического критерия, ANOVA, регрессия, психометрика, SPSS и практические задачи.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "СтатЛаб — статистика для психологов",
    description:
      "Интерактивный тренажёр по статистике: от выбора критерия и проверки гипотез до психометрики и чтения результатов SPSS.",
    siteName: "СтатЛаб",
    locale: "ru_RU",
    type: "website",
    images: [
      {
        url: "/og-statlab-v3.png",
        width: 1200,
        height: 630,
        alt: "СтатЛаб — интерактивный тренажёр по статистике для психологов",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "СтатЛаб — статистика для психологов",
    description:
      "Критерии, модели, психометрика и практика — в одной интерактивной лаборатории.",
    images: ["/og-statlab-v3.png"],
  },
  other: {
    "codex-preview": "development",
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg?v=5", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.svg?v=5",
    apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { const theme = localStorage.getItem("psy-stat-lab-theme"); document.documentElement.dataset.theme = ["studio","observatory","high-contrast"].includes(theme) ? theme : "studio" } catch {}`,
          }}
        />
      </head>
      <body>
        <MotionRoot>
          <SiteHeader />
          {children}
        </MotionRoot>
        <SectorFooter />
      </body>
    </html>
  );
}
