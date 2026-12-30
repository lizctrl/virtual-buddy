"use client";

import { useId, useRef, useState } from "react";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { filterOwnedBusinesses, type OwnedBusiness } from "@/app/lib/owned-businesses";
import { t } from "@/app/lib/i18n";
import styles from "./BusinessSelector.module.css";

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
    if (current && !currentMatches) options.unshift({ value: current.id, label: t("{name} · negocio actual", { name: current.name }) });
    return <div ref={root} role="group" aria-label={t("Mis negocios")} className={styles.bar}>
        <div className={styles.search}>
            <svg aria-hidden="true" className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" />
            </svg>
            <Input type="search" aria-label={t("Buscar en mis negocios")} placeholder={t("Buscar negocio")} value={search} maxLength={200}
                aria-describedby={hint} className="w-full min-w-0"
                onChange={event => setSearch(event.target.value)} />
            {search !== "" && <button type="button" aria-label={t("Limpiar búsqueda")} className={styles.clear} onClick={() => {
                setSearch(""); root.current?.querySelector("input")?.focus();
            }}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="m8 8 8 8M16 8l-8 8" /></svg>
            </button>}
        </div>
        <div className={styles.selection}>
            <Select aria-label={t("Seleccionar negocio")} value={selected} options={options} className="w-full"
                onChange={event => {
                    const id = Number(event.target.value);
                    if (!businesses.some(business => business.id === id)) return;
                    onSelect(id);
                    setSearch("");
                }} />
        </div>
        <p id={hint} role="status" aria-atomic="true" className="sr-only">{search.trim() ? matches.length ? t("{count} de {count2} negocios coinciden.", { count: matches.length, count2: businesses.length }) : t("Sin coincidencias. Tu negocio actual sigue seleccionado.") : t("{count} negocios disponibles.", { count: businesses.length })} {t("El negocio actual se conserva hasta que elijas otro.")}</p>
    </div>;
}
