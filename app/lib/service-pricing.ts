import { currentLocale, formatLocale, t } from "@/app/lib/i18n";
// Un precio vacío significa «sin precio», no un servicio gratis. Cero sí es un precio válido.
export const serviceCurrencies = Intl.supportedValuesOf('currency');
export function parseServicePrice(input: Record<string, unknown>):
    { ok: true; data?: { priceAmount: string | null; currency: string | null } } | { ok: false; message: string } {
    if (!Object.hasOwn(input, 'priceAmount') && !Object.hasOwn(input, 'currency')) return { ok: true };
    if (input.priceAmount === null && input.currency === null) return { ok: true, data: { priceAmount: null, currency: null } };
    const amount = input.priceAmount, currency = input.currency;
    if (typeof amount !== 'string' || !/^(?:0|[1-9]\d{0,13})(?:\.\d{1,4})?$/.test(amount) || typeof currency !== 'string' || !serviceCurrencies.includes(currency))
        return { ok: false, message: t("Escribe un precio válido y selecciona su moneda.") };
    const decimals = new Intl.NumberFormat('es-CR', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    if ((amount.split('.')[1] ?? '').replace(/0+$/, '').length > decimals)
        return { ok: false, message: t("La moneda {currency} admite hasta {decimals} decimales.", { currency, decimals }) };
    return { ok: true, data: { priceAmount: amount, currency } };
}
/** Colones con su símbolo y sin decimales vacíos; las demás monedas conservan su código. */
export function displayMoney(amount: string, currency: string) {
    if (currency !== 'CRC') return formatServiceMoney(amount, currency);
    return `₡${formatServiceMoney(amount, currency).slice(4).replace(currentLocale() === 'en' ? /\.0+$/ : /,0+$/, '')}`;
}
export function formatServiceMoney(amount: string, currency: string) {
    // Conservamos el importe como texto; BigInt permite agrupar enteros grandes sin redondearlos.
    const [integer, fraction = ''] = amount.split('.');
    const digits = new Intl.NumberFormat('es-CR', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    const separator = new Intl.NumberFormat(formatLocale()).formatToParts(1.1).find(part => part.type === 'decimal')?.value ?? ',';
    const decimals = fraction.replace(/0+$/, '');
    const length = Math.max(digits, decimals.length);
    return `${currency} ${new Intl.NumberFormat(formatLocale()).format(BigInt(integer))}${length ? separator + fraction.padEnd(length, '0') : ''}`;
}
