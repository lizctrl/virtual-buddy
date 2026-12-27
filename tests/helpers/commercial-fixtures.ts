import { prisma } from "@/app/lib/db";

/** Explicit commercial rows for legitimate owners; never bypass server checks. */
export async function authorizeFixtureBusiness(userId: number, businessId: number) {
    await prisma.ownerAuthorization.upsert({
        where: { userId_businessId: { userId, businessId } },
        create: { userId, businessId, grantedBy: userId },
        update: { state: true, revokedAt: null }
    });
    const plan = await prisma.plan.create({ data: {
        name: "Synthetic test plan", amount: "100.00", currency: "CRC", intervalMonths: 1
    } });
    await prisma.subscription.upsert({
        where: { businessId },
        create: { businessId, planId: plan.id, amount: plan.amount, currency: plan.currency,
            intervalMonths: 1, periodStart: new Date("2020-01-01T00:00:00Z"), periodEnd: new Date("2099-01-01T00:00:00Z") },
        update: { status: "ACTIVE", state: true, periodEnd: new Date("2099-01-01T00:00:00Z") }
    });
}

export async function grantFixtureSuperAdmin(userId: number) {
    return prisma.platformRoleGrant.create({ data: { userId, role: "SUPER_ADMIN" } });
}
