// No account creation, password handling or automatic execution. Inspect unless --apply.
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
    const args = process.argv.slice(2);
    let email; let apply = false;
    for (let index = 0; index < args.length; index++) {
        if (args[index] === "--apply") { if (apply) throw Error("Duplicate --apply"); apply = true; }
        else if (args[index] === "--email" && !email && args[index + 1] && !args[index + 1].startsWith("--")) email = args[++index].trim().toLowerCase();
        else throw Error("Usage: --email <approved-ti-account> [--apply]");
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("Provide the explicitly approved TI email with --email");
    const connection = new URL(process.env.DATABASE_URL ?? "");
    console.log(JSON.stringify({ host: connection.hostname, database: connection.pathname.slice(1), dryRun: !apply }));
    await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67203, 1)`;
        const account = await tx.user.findFirst({ where: { email, state: true }, select: { id: true, email: true, createdAt: true } });
        if (!account) throw Error("Register the approved TI account first; no account was created");
        if (!account.createdAt) throw Error("Historical accounts cannot be implicitly promoted; register a separate TI account");
        if (await tx.business.count({ where: { ownerId: account.id } }) || await tx.ownerAuthorization.count({ where: { userId: account.id } })) throw Error("Use a separate TI account without business ownership");
        const grant = await tx.platformRoleGrant.findFirst({ where: { userId: account.id, role: "SUPER_ADMIN", state: true, revokedAt: null } });
        console.log(JSON.stringify({ accountId: account.id, email: account.email, existingSuperAdmin: !!grant, eligible: true }));
        if (!apply || grant) return;
        const created = await tx.platformRoleGrant.create({ data: { userId: account.id, role: "SUPER_ADMIN" } });
        await tx.commercialAudit.create({ data: { actorId: account.id, action: "BOOTSTRAP_SUPER_ADMIN", targetType: "PLATFORM_ROLE_GRANT", targetId: created.id, detail: { source: "restricted-operator-cli", note: "Operator-approved provisioning for this pre-registered TI account; actorId identifies the provisioned account, not an authenticated web actor." } } });
        console.log(JSON.stringify({ granted: true, accountId: account.id, role: created.role }));
    });
}
main().catch(error => { console.error(error instanceof Error && !error.name.startsWith("Prisma") ? error.message : "SuperAdmin setup failed; inspect server connectivity without exposing credentials"); process.exitCode = 1; }).finally(() => db.$disconnect());
