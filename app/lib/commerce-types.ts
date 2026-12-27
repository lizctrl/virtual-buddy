/** JSON contracts. Money is exact decimal text and never combined across currencies. */
export interface CommerceCapabilities { superAdmin: boolean; owner: boolean; authorizedBusinessIds: number[]; }
export interface ActivationRequestView { id: number; userId: number; name: string; description: string; cantonCode: number | null; status: string; businessId: number | null; createdAt: string; }
export interface PlanView { id: number; name: string; amount: string; currency: string; intervalMonths: number; state: boolean; }
export interface PaymentView { id: number; requestId: number | null; businessId: number | null; amount: string; currency: string; method: string; reference: string; status: string; paidAt: string; appliedAt: string | null; }
export interface SubscriptionView { id: number; businessId: number; planId: number; amount: string; currency: string; intervalMonths: number; status: string; periodStart: string; periodEnd: string; }
export interface CommerceAccount { capabilities: CommerceCapabilities; requests: ActivationRequestView[]; }
export interface AdminCommerceOverview {
 counts: { users: number; businesses: number; activeBusinesses: number; authorizedOwners: number; reservations: number; pendingRequests: number; pendingPayments: number; expiredSubscriptions: number; upcomingRenewals: number; };
 cashTrend: { month: string; currency: string; collected: string }[];
 methodology: string;
 recurring: { currency: string; mrr: string; arr: string; collected: string; }[];
 requests: ActivationRequestView[]; plans: PlanView[]; payments: PaymentView[]; subscriptions: SubscriptionView[];
 totals: { requests: number; plans: number; payments: number; subscriptions: number; businesses: number; users: number; owners: number; audits: number; };
 businesses: { id: number; name: string; ownerId: number | null; pilotAccess: boolean; state: boolean }[];
 users: { id: number; name: string; last_name: string; state: boolean }[];
 owners: { userId: number; businessId: number; state: boolean; revokedAt: string | null }[];
 audits: { id: number; actorId: number; action: string; targetType: string; targetId: number; createdAt: string }[];
 generatedAt: string;
}
export type AdminCommerceAction =
 | { action: "plan"; name: string; amount: string; currency: string; intervalMonths: number }
 | { action: "payment"; requestId?: number; businessId?: number; amount: string; currency: string; method: string; reference: string; paidAt: string; idempotencyKey: string }
 | { action: "verifyPayment"; paymentId: number }
 | { action: "activate"; requestId?: number; businessId?: number; paymentId: number; planId: number; periodStart: string; periodEnd: string }
 | { action: "suspend" | "cancel" | "revokeOwner" | "resume"; businessId: number; reason: string };
