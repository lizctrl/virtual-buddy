"use client";

import { useId, useRef, useState } from "react";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { filterOwnedBusinesses, type OwnedBusiness } from "@/app/lib/owned-businesses";
import { panelSecondary } from "./panel-styles";

export default function BusinessSelector({ businesses, selected, onSelect }: {
    businesses: OwnedBusiness[]; selected: number; onSelect: (id: number) => void;
}) {
    const [search, setSearch] = useState("");
    const root = useRef<HTMLDivElement>(null);
    const hint = useId();
    const matches = filterOwnedBusinesses(businesses, search);
    const current = businesses.find(business => business.id === selected);
    const currentMatches = matches.some(business => business.id === selected);
    const options = matches.map(business => ({ value: business.id, label: business.name }));
    if (current && !currentMatches) options.unshift({ value: current.id, label: `${current.name} · negocio actual` });
    return <div ref={root} className="w-full min-w-0 max-w-sm space-y-2 rounded-xl border border-indigo-100 bg-white p-3">
        <Input type="search" label="Buscar en mis negocios" value={search} maxLength={200}
            aria-describedby={hint} className="w-full min-w-0"
            onChange={event => setSearch(event.target.value)} />
        <p id={hint} className="text-xs text-slate-600">Busca por nombre o descripción. El negocio actual se conserva hasta que elijas otro.</p>
        <Select label="Seleccionar negocio" value={selected} options={options} className="w-full"
            onChange={event => {
                const id = Number(event.target.value);
                if (!businesses.some(business => business.id === id)) return;
                onSelect(id);
                setSearch("");
            }} />
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" aria-atomic="true" className="text-xs text-slate-600">{search.trim() ? matches.length ? `${matches.length} de ${businesses.length} negocios coinciden.` : "Sin coincidencias. Tu negocio actual sigue seleccionado." : `${businesses.length} negocios disponibles.`}</p>
            {search !== "" && <button type="button" className={`${panelSecondary} min-h-11`} onClick={() => {
                setSearch(""); root.current?.querySelector("input")?.focus();
            }}>Limpiar búsqueda</button>}
        </div>
    </div>;
}
