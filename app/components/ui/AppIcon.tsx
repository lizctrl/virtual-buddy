import { Copy, Coffee, Undo2, Redo2, Pencil, LockKeyhole, Camera, Trash2, Ban, Check, X, MessageCircle, Mail, Phone, MapPin, MessageSquareText, ArrowRight, ArrowUpRight, Banknote, Clock3, Tag, ChartNoAxesCombined, Store, Smartphone, Ellipsis, CreditCard, Settings, UsersRound, ClipboardList, ArrowLeft, CircleHelp, Share2, Link as LinkIcon, LayoutDashboard, Compass, CalendarDays, CalendarPlus, CalendarCheck, UserRound, UserRoundPlus, LogOut, LogIn, Bell, Zap, Inbox, CircleCheck, Plus, LayoutGrid, Palette, Image as ImageIcon } from "lucide-react";
import { FacebookIcon, InstagramIcon } from "./social-icons";

const icons = { copy: Copy, break: Coffee, undo: Undo2, redo: Redo2, success: Check, close: X, block: Ban, edit: Pencil, remove: Trash2, photo: Camera, message: MessageCircle, email: Mail, lock: LockKeyhole, phone: Phone, location: MapPin, note: MessageSquareText, hours: Clock3, services: Tag, statistics: ChartNoAxesCombined, business: Store, subscription: CreditCard, settings: Settings, clients: UsersRound, reservations: ClipboardList, back: ArrowLeft, forward: ArrowRight, open: ArrowUpRight, income: Banknote, help: CircleHelp, share: Share2, link: LinkIcon, panel: LayoutDashboard, explore: Compass, calendar: CalendarDays, add: CalendarPlus, book: CalendarCheck, profile: UserRound, addPerson: UserRoundPlus, logout: LogOut, login: LogIn, notifications: Bell, actions: Zap, inbox: Inbox, done: CircleCheck, plus: Plus, grid: LayoutGrid, palette: Palette, image: ImageIcon, app: Smartphone, instagram: InstagramIcon, facebook: FacebookIcon, other: Ellipsis };
export type AppIconName = keyof typeof icons;
/** One icon vocabulary across public, client and business screens. Editar: edit; borrar o quitar: remove; bloquear: block (CONSTITUTION.md). */
export default function AppIcon({ name, className = "size-5" }: { name: AppIconName; className?: string }) {
    const Icon = icons[name];
    return <Icon aria-hidden="true" className={className} strokeWidth={1.75} />;
}
