"use client";

import { useLayoutEffect } from "react";
import { applyTheme } from "@/app/lib/theme";
import { useTheme } from "./use-theme";

/** En el layout raíz: mantiene el tema al día con el dispositivo y con otras pestañas, aunque la página no tenga selector. */
export default function ThemeSync() {
    useTheme();
    // Next dibuja en el navegador algunas páginas «no encontrada», y ahí `themeScript` no corre.
    useLayoutEffect(applyTheme, []);
    return null;
}
