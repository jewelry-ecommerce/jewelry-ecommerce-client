import { afterEach, describe, expect, it, vi } from "vitest";
import { isJavaBackend, javaApiPath, normalizeJavaPage, unwrapJavaResponse } from "./java-backend.config";

afterEach(() => vi.unstubAllEnvs());

describe("Java contract transport", () => {
  it("enables Java only when explicitly configured", () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_PROVIDER", "JAVA");
    expect(isJavaBackend()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_BACKEND_PROVIDER", "NEST");
    expect(isJavaBackend()).toBe(false);
  });
  it.each([
    ["iam/customer/login", "auth/login"],
    ["iam/customer/profile", "storefront/me"],
    ["catalog/search/trending", "storefront/product/search/trending"],
    ["catalog/search/suggestions", "storefront/product/search/suggestions"],
    ["catalog/search/history", "storefront/product/search/history"],
    ["catalog/search/history/keyword", "storefront/product/search/history/keyword"],
    ["/cart/cart", "storefront/cart/cart"],
    ["cart/cart/merge", "storefront/cart/cart/merge"],
    ["cart/cart/batch-add", "storefront/cart/cart/batch-add"],
    ["ai/stylist/recommendations", "storefront/ai/stylist/recommendations"],
    ["ai/stylist/sessions", "storefront/ai/stylist/sessions"],
    ["catalog/products/ring", "storefront/product/ring"],
    ["cms/storefront/pages/home", "storefront/cms/pages/home"],
    ["order/orders/me/123", "storefront/order/123"],
    ["payment/payos/start", "storefront/payment/payos/start"],
    ["payment/payos/return", "storefront/payment/payos/return"],
    ["order/order-returns/client", "storefront/order-returns"],
    ["order/order-returns/client/by-code/RT1/cancel", "storefront/order-returns/by-code/RT1/cancel"],
    ["order/orders/fee/calculate", "storefront/shipping/ghn/fee"],
    ["iam/location/provinces", "storefront/location/provinces"],
    ["iam/location/provinces/202/wards", "storefront/location/provinces/202/wards"],
    ["review/product-reviews/my/orders", "storefront/product/reviews/my/orders"],
    ["review/product-reviews/batch", "storefront/product/reviews/batch"],
    ["review/product-reviews/order/42", "storefront/product/reviews/order/42"],
  ])("maps %s without duplicating storefront", (source, target) => {
    expect(javaApiPath(source)).toBe(target);
    expect(javaApiPath(target)).toBe(target);
  });
  it("unwraps successful responses without converting numeric IDs", () => {
    expect(unwrapJavaResponse({ status: 200, data: { id: 17 } })).toEqual({ id: 17 });
  });
  it("keeps validation errors readable", () => {
    const failure = { status: 400, message: "Không đủ tồn kho", data: null };
    expect(unwrapJavaResponse(failure)).toEqual(failure);
  });
  it("normalizes the Java PageResponse with one-based paging", () => {
    const page = normalizeJavaPage({ content: [{ id: 7 }], page: 2, size: 20, totalElements: 21, totalPages: 2 });
    expect(page).toMatchObject({ list: [{ id: 7 }], total: 21, pagination: {
      currentPage: 2, hasNextPage: false, hasPreviousPage: true
    } });
  });
});
it('Java omits data for an unconfigured public resource', () => {
  expect(unwrapJavaResponse({ status: 200, message: 'OK' })).toBeNull();
});
