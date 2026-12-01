// Dry run by default. Only expired abuse counters are eligible; no user data.
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
    const args = process.argv.slice(2);
    if (args.some(arg => arg !== '--apply')) throw Error('Only --apply is supported');
    const [{ count }] = await db.$queryRaw`SELECT count(*)::int AS count FROM request_rate_limits WHERE expires_at < CURRENT_TIMESTAMP - interval '1 day'`;
    console.log(JSON.stringify({ eligibleExpiredCounters: count, dryRun: !args.includes('--apply') }));
    if (!args.includes('--apply')) return;
    const removed = await db.$executeRaw`
        DELETE FROM request_rate_limits WHERE id IN (
            SELECT id FROM request_rate_limits
            WHERE expires_at < CURRENT_TIMESTAMP - interval '1 day'
            ORDER BY expires_at LIMIT 1000 FOR UPDATE SKIP LOCKED
        ) AND expires_at < CURRENT_TIMESTAMP - interval '1 day'
    `;
    console.log(JSON.stringify({ removedCounters: removed, batchLimit: 1000 }));
}
main().catch(() => { console.error('Rate counter maintenance failed'); process.exitCode = 1; })
    .finally(() => db.$disconnect());
