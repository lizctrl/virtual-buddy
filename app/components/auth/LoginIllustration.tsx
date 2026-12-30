import { Bell, CalendarCheck, ChartNoAxesColumnIncreasing, UsersRound, type LucideIcon } from "lucide-react";

type Point = readonly [number, number];
const base: Point = [977, 318];

/** Una hoja de la base a la punta. `bend` la curva hacia un lado. */
function Leaf({ tip, width, bend = 0, shade = 0 }: { tip: Point; width: number; bend?: number; shade?: 0 | 1 | 2 }) {
    const [x, y] = [tip[0] - base[0], tip[1] - base[1]], length = Math.hypot(x, y), nx = -y / length, ny = x / length;
    const at = (along: number, side: number) => `${(base[0] + x * along + nx * side).toFixed(1)} ${(base[1] + y * along + ny * side).toFixed(1)}`;
    const end = tip.join(" ");
    return <g>
        <path d={`M${at(0, 0)}C${at(.35, bend + width)} ${at(.72, bend + width)} ${end}C${at(.72, bend - width)} ${at(.35, bend - width)} ${at(0, 0)}Z`} fill={`url(#login-leaf-${shade})`} />
        <path d={`M${at(0, 0)}Q${at(.5, bend)} ${end}`} fill="none" stroke="#D3F2B4" strokeOpacity=".55" strokeWidth="1.4" />
    </g>;
}

/** Pieza de vidrio con un icono. `matrix` la inclina como en la perspectiva de la portátil. */
function Tile({ matrix, icon: Icon, pale = false }: { matrix: string; icon: LucideIcon; pale?: boolean }) {
    return <g transform={`matrix(${matrix})`}>
        <rect x="6" y="3" width="100" height="100" rx="15" fill={pale ? "#B9E8E3" : "#8FDCCF"} />
        <rect width="100" height="100" rx="15" fill={pale ? "url(#login-tile-pale)" : "url(#login-tile)"} stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" />
        <Icon x="19" y="19" width="62" height="62" color="#0B7A75" strokeWidth={2.4} />
    </g>;
}

const events: readonly [x: number, y: number, width: number, color: string][] = [
    [112, 72, 42, "#8FE3C0"], [112, 97, 42, "#B5B0EE"], [112, 126, 42, "#FFB65C"],
    [162, 64, 42, "#B5B0EE"], [162, 107, 42, "#8FE3C0"], [212, 60, 44, "#8FE3C0"], [212, 98, 44, "#8FE3C0"], [262, 82, 44, "#8FE3C0"]
];

/** Una portátil con la agenda abierta. Es un adorno: no lleva textos ni datos. */
export default function LoginIllustration({ className = "" }: { className?: string }) {
    return <svg aria-hidden="true" viewBox="835 188 508 432" overflow="visible" className={className}>
        <defs>
            <linearGradient id="login-leaf-0" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#2C8A3A" /><stop offset="1" stopColor="#7CCB55" /></linearGradient>
            <linearGradient id="login-leaf-1" x1="1" y1="0" x2="0" y2="1"><stop stopColor="#8AD65F" /><stop offset="1" stopColor="#37973F" /></linearGradient>
            <linearGradient id="login-leaf-2" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5DB84A" /><stop offset="1" stopColor="#1E6F31" /></linearGradient>
            <linearGradient id="login-pot"><stop stopColor="#FDFEFF" /><stop offset=".55" stopColor="#E3EAF0" /><stop offset="1" stopColor="#B9C5D0" /></linearGradient>
            <linearGradient id="login-tile" x2="1" y2="1"><stop stopColor="#D2F8EE" /><stop offset="1" stopColor="#A9EADC" /></linearGradient>
            <linearGradient id="login-tile-pale" x2="1" y2="1"><stop stopColor="#F1FCFA" /><stop offset="1" stopColor="#D3F3EE" /></linearGradient>
            <linearGradient id="login-deck" x2="1" y2="1"><stop stopColor="#D3DBE6" /><stop offset="1" stopColor="#F6F8FB" /></linearGradient>
            <linearGradient id="login-edge"><stop stopColor="#8E9CB0" /><stop offset="1" stopColor="#C6D0DC" /></linearGradient>
            <linearGradient id="login-glare" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".22" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <radialGradient id="login-shadow"><stop stopColor="#3C5C86" stopOpacity=".34" /><stop offset="1" stopColor="#3C5C86" stopOpacity="0" /></radialGradient>
        </defs>

        <ellipse cx="952" cy="424" rx="92" ry="26" fill="url(#login-shadow)" />
        <ellipse cx="1132" cy="560" rx="214" ry="58" fill="url(#login-shadow)" transform="rotate(-14 1132 560)" />

        <path d="M918 326C920 366 926 398 934 412Q950 432 988 430L1030 424V326Z" fill="url(#login-pot)" />
        <ellipse cx="974" cy="326" rx="56" ry="17" fill="#F7FAFC" /><ellipse cx="974" cy="327" rx="48" ry="13" fill="#4B3A2E" />
        <Leaf tip={[881, 296]} width={17} bend={12} shade={2} />
        <Leaf tip={[1047, 262]} width={17} bend={-12} shade={2} />
        <Leaf tip={[893, 246]} width={18} bend={8} />
        <Leaf tip={[1034, 207]} width={18} bend={-8} shade={1} />
        <Leaf tip={[944, 203]} width={20} bend={3} shade={1} />
        <Leaf tip={[1022, 290]} width={14} bend={-8} />
        <Leaf tip={[930, 318]} width={11} bend={8} />

        {/* La base se dibuja plana y la matriz la acuesta. */}
        <g transform="matrix(.7438 -.2969 .7412 .5235 966 531)"><rect width="320" height="170" rx="13" fill="url(#login-edge)" /></g>
        <g transform="matrix(.7438 -.2969 .7412 .5235 966 519)">
            <rect width="320" height="170" rx="13" fill="url(#login-deck)" stroke="#fff" strokeWidth="1.2" />
            <rect x="18" y="14" width="284" height="82" rx="5" fill="#C3CDDA" />
            {[0, 1, 2, 3, 4].flatMap(row => Array.from({ length: 14 }, (_, key) => row === 4 && key > 3 && key < 9 ? null :
                <rect key={`${row}-${key}`} x={21 + key * 20} y={17 + row * 15.6} width="17.6" height="13" rx="2.6" fill="#1B2F42" />))}
            <rect x="101" y="79.4" width="97.6" height="13" rx="2.6" fill="#1B2F42" />
            <rect x="108" y="105" width="104" height="54" rx="6" fill="#DCE3EC" stroke="#B9C4D1" strokeWidth="1.2" />
        </g>

        <g transform="matrix(.7594 -.2469 .15 .985 942 319)"><rect x="-5" y="-6" width="330" height="211" rx="13" fill="#A9B6C6" /></g>
        <g transform="matrix(.7594 -.2469 .15 .985 937 321)">
            <rect x="-5" y="-6" width="330" height="211" rx="13" fill="#132B3C" />
            <svg x="5" y="5" width="310" height="188" viewBox="5 5 310 188">
                <rect x="5" y="5" width="310" height="188" rx="6" fill="#fff" />
                <rect x="5" y="5" width="56" height="188" fill="#0E4A4E" />
                <rect x="13" y="13" width="12" height="12" rx="3.5" fill="#86EFD8" /><rect x="29" y="17" width="25" height="4" rx="2" fill="#fff" />
                <rect x="10" y="38" width="46" height="13" rx="4" fill="#86EFD8" fillOpacity=".28" />
                {[0, 1, 2, 3, 4, 5].map(row => <g key={row} fill="#D7F3EE"><circle cx="18" cy={44.5 + row * 18} r="2.8" /><rect x="25" y={42.7 + row * 18} width={row % 2 ? 19 : 25} height="3.6" rx="1.8" /></g>)}
                <rect x="72" y="15" width="44" height="7" rx="3.5" fill="#18343B" /><rect x="272" y="12" width="34" height="13" rx="4" fill="#2FB69C" />
                {[108, 158, 208, 258].map(x => <g key={x}><path d={`M${x} 34V193`} stroke="#DFE7EB" strokeWidth="1" /><rect x={x + 12} y="40" width="24" height="4.5" rx="2.2" fill="#5A6D73" /></g>)}
                {[52, 80, 108, 136, 164].map(y => <g key={y}><path d={`M61 ${y}H315`} stroke="#DFE7EB" strokeWidth="1" /><rect x="76" y={y + 5} width="20" height="4" rx="2" fill="#A9B8BE" /></g>)}
                {events.map(([x, y, width, color]) => <g key={`${x}-${y}`}><rect x={x} y={y} width={width} height="19" rx="3.5" fill={color} /><rect x={x + 6} y={y + 6} width={width - 18} height="3" rx="1.5" fill="#18343B" fillOpacity=".55" /><rect x={x + 6} y={y + 11.5} width={width - 26} height="2.4" rx="1.2" fill="#18343B" fillOpacity=".35" /></g>)}
                <path d="M5 5H200L80 193H5Z" fill="url(#login-glare)" />
            </svg>
        </g>

        <Tile matrix=".73 .22 0 .87 1204 193" icon={CalendarCheck} />
        <Tile matrix=".62 -.16 0 .71 846 358" icon={Bell} pale />
        <Tile matrix=".72 .19 0 .78 1260 358" icon={UsersRound} pale />
        <Tile matrix=".88 .33 0 .88 875 458" icon={ChartNoAxesColumnIncreasing} />
    </svg>;
}
