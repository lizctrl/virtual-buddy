import Link from "next/link";
import { legalVersions, type LegalDocumentKey } from "@/app/lib/legal";

export type LegalChoice = Record<LegalDocumentKey, boolean>;
export const noLegalChoice: LegalChoice = { privacy: false, terms: false };
/** Versions sent to the API; an unchecked box is never sent as accepted. */
export const legalPayload = (choice: LegalChoice) => ({
    privacyVersion: choice.privacy ? legalVersions.privacy : null,
    termsVersion: choice.terms ? legalVersions.terms : null
});

/** Never pre-checked, and one box per document: each acceptance is its own decision. */
export default function LegalAcceptanceFields({ value, onChange }: { value: LegalChoice; onChange: (value: LegalChoice) => void }) {
    return (
        <div className="grid gap-1">
            {([
                ["privacy", "Acepto la", "política de privacidad", "/privacy"],
                ["terms", "Acepto las", "condiciones de uso", "/terms"]
            ] as const).map(([key, lead, name, href]) =>
                <div key={key} className="flex min-h-11 items-center gap-3 text-sm">
                    <input id={`accept-${key}`} type="checkbox" required checked={value[key]}
                        onChange={event => onChange({ ...value, [key]: event.target.checked })}
                        className="size-5 shrink-0 accent-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700" />
                    <p>
                        <label htmlFor={`accept-${key}`}>{lead} {name}.</label>{" "}
                        <Link href={href} target="_blank" className="inline-flex min-h-11 items-center font-medium text-indigo-700 underline"
                            aria-label={`Leer ${name} (se abre en otra pestaña)`}>Leer</Link>
                    </p>
                </div>)}
        </div>
    );
}
