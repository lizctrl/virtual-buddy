import Link from "next/link";
import { t } from "@/app/lib/i18n";
import { legalVersions } from "@/app/lib/legal";

/** Versions sent to the API; an unchecked box is never sent as accepted. */
export const legalPayload = (accepted: boolean) => ({
    privacyVersion: accepted ? legalVersions.privacy : null,
    termsVersion: accepted ? legalVersions.terms : null
});

/** One box for both texts (owner's decision, 2026-12-28), never pre-checked; the link opens the page that shows both. */
export default function LegalAcceptanceFields({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
    return (
        <div className="flex min-h-11 items-center gap-3 text-sm">
            <input id="accept-legal" type="checkbox" required checked={value} onChange={event => onChange(event.target.checked)}
                className="size-5 shrink-0 accent-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" />
            <p className="leading-snug">
                <label htmlFor="accept-legal">{t("Acepto la política de privacidad y las condiciones de uso.")}</label>{" "}
                <Link href="/legal" target="_blank" className="relative font-medium text-brand-700 underline after:absolute after:-inset-x-2 after:-inset-y-3"
                    aria-label={t("Leer política de privacidad y condiciones de uso (se abre en otra pestaña)")}>{t("Leer")}</Link>
            </p>
        </div>
    );
}
