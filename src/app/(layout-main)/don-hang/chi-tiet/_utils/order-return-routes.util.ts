import {
  ORDER_DETAIL_BASE_PATH,
  buildOrderDetailPath,
  persistOrderDetailContext,
  readOrderDetailContext,
  type OrderDetailContext,
} from "@/utils/order/order-detail-context.util";

export type OrderReturnRequestFlow = "refund" | "exchange";

export type OrderReturnNavigationOptions = {
  source?: string | null;
  trackingPhone?: string | null;
};

function buildTrackingAwareQuery(searchQuery: string | undefined, options?: OrderReturnNavigationOptions): string {
  const params = new URLSearchParams(searchQuery?.replace(/^\?/, "") || "");
  const source = options?.source === "tracking" || params.get("source") === "tracking" ? "tracking" : options?.source ?? null;
  const phone = options?.trackingPhone?.trim() || params.get("phone")?.trim() || "";

  if (source === "tracking") {
    params.set("source", "tracking");
    if (phone) params.set("phone", phone);
  }

  return params.toString();
}

function persistContextForNavigation(orderCode: string, options?: OrderReturnNavigationOptions): void {
  const existing = readOrderDetailContext();
  const source = options?.source === "tracking" || (!options?.source && existing?.source === "tracking") ? "tracking" : options?.source;
  const trackingPhone = options?.trackingPhone?.trim() || existing?.trackingPhone;

  const context: OrderDetailContext = {
    orderCode: orderCode.trim(),
    ...(existing?.orderId ? { orderId: existing.orderId } : {}),
    ...(source === "tracking"
      ? {
          source: "tracking" as const,
          ...(trackingPhone ? { trackingPhone } : {}),
        }
      : {}),
  };
  persistOrderDetailContext(context);
}

/** Form tạo yêu cầu đổi hàng / hoàn tiền. */
export function buildOrderReturnRequestHref(
  orderCode: string,
  flow: OrderReturnRequestFlow,
  searchQuery?: string,
  options?: OrderReturnNavigationOptions,
): string {
  persistContextForNavigation(orderCode, options);
  const path = flow === "exchange" ? `${ORDER_DETAIL_BASE_PATH}/yeu-cau-doi-hang` : `${ORDER_DETAIL_BASE_PATH}/yeu-cau-hoan-tien`;
  const query = buildTrackingAwareQuery(searchQuery, options);
  return query ? `${path}?${query}` : path;
}

/** Chi tiết đơn hàng gốc (sau khi gửi yêu cầu đổi/trả hoặc breadcrumb). */
export function buildOrderDetailHref(
  orderCode: string,
  options?: OrderReturnNavigationOptions & { searchQuery?: string },
): string {
  persistContextForNavigation(orderCode, options);
  return buildOrderDetailPath({
    source: options?.source,
    searchQuery: buildTrackingAwareQuery(options?.searchQuery, options),
  });
}

export interface BuildOrderReturnDetailHrefOptions {
  orderReturnCode?: string | null;
  orderReturnId?: string | null;
}

/** Đường dẫn xem chi tiết yêu cầu đổi / trả. */
export function buildOrderReturnExchangeDetailHref(
  orderCode: string,
  searchQuery?: string,
  ref?: string | null | BuildOrderReturnDetailHrefOptions,
  options?: OrderReturnNavigationOptions,
): string {
  persistContextForNavigation(orderCode, options);
  const base = `${ORDER_DETAIL_BASE_PATH}/chi-tiet-doi-tra-hoan-tien`;
  const parts: string[] = [];
  const query = buildTrackingAwareQuery(searchQuery, options);
  if (query) parts.push(query);

  const opts: BuildOrderReturnDetailHrefOptions = ref != null && typeof ref === "object" ? ref : { orderReturnCode: ref ?? undefined };

  if (opts.orderReturnCode) {
    parts.push(`orderReturnCode=${encodeURIComponent(opts.orderReturnCode)}`);
  } else if (opts.orderReturnId) {
    parts.push(`orderReturnId=${encodeURIComponent(opts.orderReturnId)}`);
  }

  return parts.length ? `${base}?${parts.join("&")}` : base;
}

/** Sau khi tạo yêu cầu: ưu tiên returnCode, không có thì dùng id. */
export function buildOrderReturnDetailHrefAfterCreate(
  orderCode: string,
  searchQuery: string | undefined,
  created: { id: string; returnCode?: string | null; orderReturnCode?: string | null },
  options?: OrderReturnNavigationOptions,
): string {
  const returnCode = created.returnCode?.trim() || created.orderReturnCode?.trim();
  if (returnCode) {
    return buildOrderReturnExchangeDetailHref(orderCode, searchQuery, { orderReturnCode: returnCode }, options);
  }
  if (created.id) {
    return buildOrderReturnExchangeDetailHref(orderCode, searchQuery, { orderReturnId: created.id }, options);
  }
  return buildOrderReturnExchangeDetailHref(orderCode, searchQuery, undefined, options);
}
