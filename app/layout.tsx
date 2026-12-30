import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import LocaleProvider from "./components/i18n/LocaleProvider";
import ThemeSync from "./components/theme/ThemeSync";
import { siteUrl } from "./lib/site";
import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import { themeScript } from "./lib/theme";

const description = () =>
  t("Encuentra negocios de Costa Rica y agenda tu cita en línea. Para negocios: agenda, servicios y horarios en un solo lugar.");

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await loadLocale();
  return {
    metadataBase: siteUrl,
    applicationName: "Virtual Buddy",
    title: { default: t("Virtual Buddy · Agenda citas en Costa Rica"), template: "%s · Virtual Buddy" },
    description: description(),
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : "es_CR",
      siteName: "Virtual Buddy",
      title: t("Virtual Buddy · Agenda citas en Costa Rica"),
      description: description(),
    },
    twitter: { card: "summary_large_image", title: t("Virtual Buddy · Agenda citas en Costa Rica"), description: description() },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, messages } = await loadLocale();
  return (
    <html
      lang={locale}
      // The theme script and browser extensions add attributes before React hydrates this element.
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full flex flex-col"><LocaleProvider locale={locale} messages={messages}><ThemeSync />{children}</LocaleProvider></body>
    </html>
  );
}
