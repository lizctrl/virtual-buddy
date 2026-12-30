/** Un calendario y una pregunta. Solo acompaña: no dice nada que no esté en el texto. */
export default function HelpIllustration({ className = "" }: { className?: string }) {
    return <svg aria-hidden="true" data-theme="light" viewBox="0 0 260 150" fill="none" className={className}>
        <rect x="104" y="26" width="140" height="108" rx="14" fill="#fff" fillOpacity=".12" />
        <rect x="96" y="20" width="140" height="108" rx="14" fill="var(--app-brand-soft)" />
        <path d="M96 34a14 14 0 0 1 14-14h112a14 14 0 0 1 14 14v12H96z" fill="#91D9CF" />
        <path d="M124 12v14M208 12v14" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        {[0, 1, 2].flatMap(row => [0, 1, 2, 3].map(column => <rect key={`${row}-${column}`} x={112 + column * 29} y={58 + row * 22} width="20" height="14" rx="4"
            fill={row === 1 && column === 2 ? "var(--app-brand)" : "#fff"} />))}
        <path d="M30 46a26 26 0 0 1 26-26h22a26 26 0 0 1 0 52H62L44 86V70.300A26 26 0 0 1 30 46z" fill="#fff" />
        <path d="M59 39.500a8.500 8.500 0 1 1 12.500 7.500c-2.800 1.600-4 3-4 5.500" stroke="var(--app-brand-strong)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="67.500" cy="61" r="3" fill="var(--app-brand-strong)" />
    </svg>;
}
