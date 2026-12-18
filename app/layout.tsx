import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { siteUrl } from "./lib/site";

const description =
  "Encuentra negocios de Costa Rica y agenda tu cita en línea. Para negocios: agenda, servicios y horarios en un solo lugar.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: "Virtual Buddy",
  title: { default: "Virtual Buddy · Agenda citas en Costa Rica", template: "%s · Virtual Buddy" },
  description,
  openGraph: {
    type: "website",
    locale: "es_CR",
    siteName: "Virtual Buddy",
    title: "Virtual Buddy · Agenda citas en Costa Rica",
    description,
  },
  twitter: { card: "summary_large_image", title: "Virtual Buddy · Agenda citas en Costa Rica", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      // Browser extensions can add attributes before React hydrates this element.
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
