import type { Metadata, Viewport } from "next";
import { fontVars } from "./fonts";
import { DemoRaiz } from "@/demo/DemoRaiz";
import { RECUPERAR } from "@/demo/recuperar";
import "./globals.css";
import "./plataforma/plataforma.css";

export const metadata: Metadata = {
  title: { default: "Demo de la plataforma — UNACHMUN IV", template: "%s | Demo UNACHMUN IV" },
  description: "Demo estática de la plataforma de comités de UNACHMUN IV, con datos ficticios.",
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/img/logo-web.png` },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#042341", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={fontVars}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RECUPERAR }} />
      </head>
      <body>
        <DemoRaiz />
        {children}
      </body>
    </html>
  );
}
