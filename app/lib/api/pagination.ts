export type PaginationResult =
    | {
        success: true;
        page: number;
        limit: number;
        skip: number;
    }
    | {
        success: false;
        error: string;
    };

export function parsePagination(
    searchParams: URLSearchParams
): PaginationResult {

    const page = Number(
        searchParams.get("page") ?? "1"
    );

    const limit = Number(searchParams.get("limit") ?? "10");

    if (!Number.isSafeInteger(page) || page < 1) {
        return {
            success: false,
            error: "page must be a positive integer"
        };
    }

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        return {
            success: false,
            error: "limit must be between 1 and 100"
        };
    }

    if ((page - 1) * limit > 1_000_000) return { success: false, error: "Pagination offset exceeds 1000000" };

    return {
        success: true,
        page,
        limit,
        skip: (page - 1) * limit
    };
}