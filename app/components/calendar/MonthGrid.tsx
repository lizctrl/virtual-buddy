"use client";

import { Children, cloneElement, isValidElement, useId, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode, type KeyboardEvent } from "react";
import { msg, t } from "@/app/lib/i18n";
import { monthFocusTarget } from "./month-keyboard";

type DayProps = ButtonHTMLAttributes<HTMLButtonElement> & { "data-calendar-day": string };
function isDay(node: ReactNode): node is ReactElement<DayProps> {
    return isValidElement<DayProps>(node) && node.type === "button" && typeof node.props["data-calendar-day"] === "string";
}

/** Shared geometry and keyboard movement. Consumers retain their authorized data. */
export default function MonthGrid({ children, className = "", label = t("Calendario mensual"), keyboardHelpId }: {
    children: ReactNode; className?: string; label?: string; keyboardHelpId?: string;
}) {
    const ownHelpId = useId();
    const helpId = keyboardHelpId ?? ownHelpId;
    const [focusedDay, setFocusedDay] = useState<string | null>(null);
    const days = Children.toArray(children).filter(isDay).filter(day => !day.props.disabled);
    const tabStop = days.find(day => day.props["data-calendar-day"] === focusedDay) ??
        days.find(day => day.props["aria-pressed"] === true || day.props["aria-pressed"] === "true") ??
        days.find(day => day.props["aria-current"] === "date") ?? days[0];
    const tabDay = tabStop?.props["data-calendar-day"];
    function navigate(event: KeyboardEvent<HTMLDivElement>) {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-calendar-day]");
        if (!button) return;
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-calendar-day]")];
        const index = buttons.indexOf(button);
        if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const target = monthFocusTarget(event.key, index, buttons.map(day => day.matches(":disabled")));
        if (target !== null) buttons[target].focus();
    }
    return <div role="group" aria-label={label} aria-describedby={helpId} className="min-w-0 text-neutral-900">
        <div className="grid grid-cols-7 py-2 text-center text-xs font-medium text-muted" aria-hidden="true">
            {[t("Lun"), t("Mar"), t("Mié"), t("Jue"), t("Vie"), t("Sáb"), t("Dom")].map(day => <span key={day}>{day}</span>)}
        </div>
        <div onKeyDown={navigate} onFocusCapture={event => {
            const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-calendar-day]");
            if (button) setFocusedDay(button.dataset.calendarDay ?? null);
        }} className={`grid grid-cols-7 ${className}`}>
            {Children.map(children, child => isDay(child) ? cloneElement(child, {
                tabIndex: !child.props.disabled && child.props["data-calendar-day"] === tabDay ? 0 : -1
            }) : child)}
        </div>
        {!keyboardHelpId && <CalendarKeyboardHelp id={helpId} />}
    </div>;
}

const keyboardHelp = msg("Usa las flechas para recorrer fechas, Inicio y Fin para ir a los extremos de la semana y Enter o Espacio para elegir. Tab sale del calendario. Para cambiar de mes, usa los botones anterior y siguiente.");

/** `hidden` keeps the help for screen readers only. */
export function CalendarKeyboardHelp({ id, hidden = false }: { id: string; hidden?: boolean }) {
    if (hidden) return <p id={id} className="sr-only">{t(keyboardHelp)}</p>;
    return <details className="px-1 py-2 text-xs text-neutral-600">
        <summary className="min-h-11 cursor-pointer rounded py-3 font-semibold focus-visible:outline-2 focus-visible:outline-brand-600">{t("Ayuda de teclado del calendario")}</summary>
        <p id={id} className="pb-2">{t(keyboardHelp)}</p>
    </details>;
}
