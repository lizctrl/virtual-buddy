"use client";

import { Children, cloneElement, isValidElement, useId, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode, type KeyboardEvent } from "react";
import { monthFocusTarget } from "./month-keyboard";

type DayProps = ButtonHTMLAttributes<HTMLButtonElement> & { "data-calendar-day": string };
function isDay(node: ReactNode): node is ReactElement<DayProps> {
    return isValidElement<DayProps>(node) && node.type === "button" && typeof node.props["data-calendar-day"] === "string";
}

/** Shared geometry and keyboard movement. Consumers retain their authorized data. */
export default function MonthGrid({ children, className = "", label = "Calendario mensual" }: {
    children: ReactNode; className?: string; label?: string;
}) {
    const helpId = useId();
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
    return <div role="group" aria-label={label} aria-describedby={helpId} className="min-w-0 text-slate-900">
        <div className="grid grid-cols-7 py-2 text-center text-[10px] font-semibold text-slate-600 sm:text-xs" aria-hidden="true">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(day => <span key={day}>{day}</span>)}
        </div>
        <div onKeyDown={navigate} onFocusCapture={event => {
            const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-calendar-day]");
            if (button) setFocusedDay(button.dataset.calendarDay ?? null);
        }} className={`grid grid-cols-7 ${className}`}>
            {Children.map(children, child => isDay(child) ? cloneElement(child, {
                tabIndex: !child.props.disabled && child.props["data-calendar-day"] === tabDay ? 0 : -1
            }) : child)}
        </div>
        <p id={helpId} className="px-1 py-2 text-xs text-slate-600">Usa las flechas para recorrer fechas, Inicio y Fin para ir a los extremos de la semana y Enter o Espacio para elegir. Tab sale del calendario. Para cambiar de mes, usa los botones anterior y siguiente.</p>
    </div>;
}
