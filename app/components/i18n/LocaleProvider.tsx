"use client";

import type { ReactNode } from "react";
import { LocaleContext, setLanguage, type Locale, type Messages } from "@/app/lib/i18n";

/** En el layout raíz. Cambiar de idioma recarga la página, así que el valor no cambia mientras está abierta. */
export default function LocaleProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
    if (typeof window !== "undefined") setLanguage({ locale, messages });
    return <LocaleContext value={{ locale, messages }}>{children}</LocaleContext>;
}
