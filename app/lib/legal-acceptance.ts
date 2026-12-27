import { prisma } from "./db";
import { legalVersions, type LegalDocumentKey } from "./legal";

/** Current texts this account has not accepted yet: earlier accounts, or anyone after a version change. */
export async function pendingLegal(userId: number): Promise<LegalDocumentKey[]> {
    const accepted = await prisma.legalAcceptance.findMany({ where: { userId, state: true }, select: { document: true, version: true } });
    return (Object.keys(legalVersions) as LegalDocumentKey[])
        .filter(key => !accepted.some(row => row.document === key && row.version === legalVersions[key]));
}
