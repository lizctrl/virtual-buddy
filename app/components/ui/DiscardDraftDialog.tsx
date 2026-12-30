"use client";

import { useEffect, useEffectEvent } from "react";
import { closeAlerts, confirmDiscard } from "./alerts";

/** Montar solo mientras se decide si perder un borrador. No dibuja nada: la pregunta es el Swal común. Sin poder preguntar, se conserva. */
export default function DiscardDraftDialog({ question, description, onKeep, onDiscard }: {
    question: string; description: string; onKeep: () => void; onDiscard: () => void;
}) {
    const answered = useEffectEvent((discard: boolean) => { if (discard) onDiscard(); else onKeep(); });
    const ask = useEffectEvent(() => confirmDiscard({ title: question, text: description }).catch(() => false));
    useEffect(() => {
        let active = true, open = true;
        void ask().then(discard => { open = false; if (active) answered(discard); });
        return () => { active = false; if (open) closeAlerts(); };
    }, []);
    return null;
}
