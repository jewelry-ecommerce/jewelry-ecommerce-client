"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { type OrderDetailContext, readOrderDetailContext } from "@/utils/order/order-detail-context.util";

export interface UseOrderDetailRouteResult {
  orderCode: string | null;
  source: string | null;
  trackingPhone: string | null;
  isHydrated: boolean;
}

/**
 * Resolves order identity for `/don-hang/chi-tiet` (orderCode in sessionStorage).
 * Optional `?orderCode=` query is a soft fallback for deep links / refresh edge cases.
 */
export function useOrderDetailRoute(): UseOrderDetailRouteResult {
  const searchParams = useSearchParams();
  const [context, setContext] = useState<OrderDetailContext | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const sourceFromQuery = searchParams.get("source");
  const phoneFromQuery = searchParams.get("phone")?.trim() || null;
  const queryOrderCode = searchParams.get("orderCode")?.trim() || null;

  useEffect(() => {
    setContext(readOrderDetailContext());
    setIsHydrated(true);
  }, [queryOrderCode, sourceFromQuery, phoneFromQuery]);

  const orderCode = context?.orderCode ?? queryOrderCode;
  const source = context?.source ?? (sourceFromQuery === "tracking" ? "tracking" : sourceFromQuery);
  const trackingPhone = context?.trackingPhone ?? phoneFromQuery;

  return {
    orderCode,
    source,
    trackingPhone,
    isHydrated,
  };
}
