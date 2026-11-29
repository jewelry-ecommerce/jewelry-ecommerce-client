"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Box, Stack, Switch, Typography } from "@mui/material";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "react-toastify";

import { Star01 } from "@untitledui/icons";
import { DialogComponent, TextFieldComponent } from "@/components";
import { ButtonComponent } from "@/components/button/button.component";
import { MyAccountOrderProductSummary } from "../../../../../tai-khoan/_components/my-account-history-orders/components/my-account-history-orders-list";
import { StackAlignCenter, StackRowAlignCenter, StackRowAlignCenterJustBetween } from "@/components/styled";
import { OrderDetailResponse } from "@/utils/api/checkout/checkout.interface";
import {
  deleteProductReview,
  deleteProductReviewReply,
  getProductReviewOrderByOrderId,
  replyProductReview,
  updateProductReview,
  updateProductReviewReply,
} from "@/utils/api/product/product.api";
import type { IProductReviewOrderItem, IProductReviewThreadReply } from "@/utils/api/product/product.interface";
import { PRODUCT_REVIEW_MY_ORDERS_SWR_KEY } from "@/hooks/use-reviewed-orders.hook";
import { getErrorMessage } from "@/utils/helpers/axios";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";

interface ProductReviewDialogListProps {
  open: boolean;
  order: OrderDetailResponse | null;
  onClose: () => void;
}

type EditDraft = {
  rating: number;
  headline: string;
  comment: string;
  isAnonymous: boolean;
};

const emptyDraft = (): EditDraft => ({ rating: 5, headline: "", comment: "", isAnonymous: false });

const ReviewThread = ({
  reviewId,
  replies,
  canCustomerReply,
  onChanged,
}: {
  reviewId: string;
  replies: IProductReviewThreadReply[];
  canCustomerReply?: boolean;
  onChanged: () => Promise<void>;
}) => {
  const [message, setMessage] = useState("");
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submitReply = async () => {
    if (!message.trim()) return;
    setBusy(true);
    try {
      await replyProductReview(reviewId, message.trim());
      setMessage("");
      toast.success("Đã gửi phản hồi.");
      await onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveReplyEdit = async (replyId: string) => {
    if (!editingMessage.trim()) return;
    setBusy(true);
    try {
      await updateProductReviewReply(reviewId, replyId, editingMessage.trim());
      setEditingReplyId(null);
      toast.success("Đã cập nhật phản hồi.");
      await onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const removeReply = async (replyId: string) => {
    if (!window.confirm("Xóa phản hồi này?")) return;
    setBusy(true);
    try {
      await deleteProductReviewReply(reviewId, replyId);
      toast.success("Đã xóa phản hồi.");
      await onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack sx={{ gap: "12px", mt: 1 }}>
      <Typography sx={{ ...TYPOGRAPHY_STYLES.base.semiBold, color: "#171717" }}>Trao đổi với cửa hàng</Typography>
      {replies.length === 0 ? (
        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#6B7280" }}>
          Chưa có phản hồi. Cửa hàng sẽ trả lời tại đây.
        </Typography>
      ) : (
        replies.map((reply) => {
          const isCustomer = reply.authorType === "CUSTOMER";
          const isEditing = editingReplyId === reply.id;
          return (
            <Box
              key={reply.id}
              sx={{
                p: "12px",
                borderRadius: "8px",
                bgcolor: isCustomer ? "#F8FAFC" : "#ECFFD0",
                border: "1px solid #E5E7EB",
              }}
            >
              <StackRowAlignCenterJustBetween sx={{ mb: "6px" }}>
                <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.semiBold, color: "#171717" }}>
                  {isCustomer ? reply.authorName || "Bạn" : "Cửa hàng"}
                </Typography>
                {isCustomer ? (
                  <StackRowAlignCenter sx={{ gap: "8px" }}>
                    <Typography
                      sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "#2563EB", cursor: "pointer" }}
                      onClick={() => {
                        setEditingReplyId(reply.id);
                        setEditingMessage(reply.message);
                      }}
                    >
                      Sửa
                    </Typography>
                    <Typography
                      sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "#EF4444", cursor: "pointer" }}
                      onClick={() => void removeReply(reply.id)}
                    >
                      Xóa
                    </Typography>
                  </StackRowAlignCenter>
                ) : null}
              </StackRowAlignCenterJustBetween>
              {isEditing ? (
                <Stack sx={{ gap: "8px" }}>
                  <TextFieldComponent
                    label="Sửa phản hồi"
                    value={editingMessage}
                    onValueChange={setEditingMessage}
                    multiline
                    rows={3}
                  />
                  <StackRowAlignCenter sx={{ gap: "8px" }}>
                    <ButtonComponent content="Lưu" loading={busy} onClick={() => void saveReplyEdit(reply.id)} />
                    <ButtonComponent content="Hủy" variant="outlined" onClick={() => setEditingReplyId(null)} />
                  </StackRowAlignCenter>
                </Stack>
              ) : (
                <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#171717", whiteSpace: "pre-wrap" }}>
                  {reply.message}
                </Typography>
              )}
            </Box>
          );
        })
      )}

      {canCustomerReply ? (
        <Stack sx={{ gap: "8px" }}>
          <TextFieldComponent
            label="Phản hồi cửa hàng"
            value={message}
            onValueChange={setMessage}
            multiline
            rows={3}
            placeholder="Nhập nội dung phản hồi"
          />
          <ButtonComponent content="Gửi phản hồi" loading={busy} disabled={!message.trim()} onClick={() => void submitReply()} />
        </Stack>
      ) : replies.some((item) => item.authorType === "ADMIN") ? (
        <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "#6B7280" }}>
          Đã gửi phản hồi. Chờ cửa hàng trả lời tiếp mới được gửi tiếp.
        </Typography>
      ) : null}
    </Stack>
  );
};

const ProductReviewDialogList: React.FC<ProductReviewDialogListProps> = ({ open, order, onClose }) => {
  const { mutate: globalMutate } = useSWRConfig();
  const swrKey = open && order?.id ? `product-review-order/${order.id}` : null;
  const { data, isLoading, mutate } = useSWR(swrKey, () => getProductReviewOrderByOrderId(order!.id));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft>(emptyDraft());
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setDraft(emptyDraft());
    }
  }, [open]);

  const orderItemsByProductId = useMemo(() => {
    const itemMap = new Map<string, OrderDetailResponse["items"][number]>();
    (order?.items ?? []).forEach((item) => {
      if (!itemMap.has(item.productId)) itemMap.set(item.productId, item);
    });
    return itemMap;
  }, [order?.items]);

  const reviews = data?.reviews ?? [];

  const refresh = async () => {
    await mutate();
    await globalMutate(PRODUCT_REVIEW_MY_ORDERS_SWR_KEY);
  };

  const startEdit = (review: IProductReviewOrderItem) => {
    setEditingId(review.id);
    setDraft({
      rating: review.rating,
      headline: review.headline?.trim() || "",
      comment: review.comment?.trim() || "",
      isAnonymous: Boolean(review.isAnonymous),
    });
  };

  const saveEdit = async (reviewId: string) => {
    setBusyId(reviewId);
    try {
      await updateProductReview(reviewId, {
        rating: draft.rating,
        headline: draft.headline,
        comment: draft.comment,
        isAnonymous: draft.isAnonymous,
      });
      toast.success("Đã cập nhật đánh giá.");
      setEditingId(null);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const removeReview = async (reviewId: string) => {
    if (!window.confirm("Xóa đánh giá này? Bạn có thể viết lại sau.")) return;
    setBusyId(reviewId);
    try {
      await deleteProductReview(reviewId);
      toast.success("Đã xóa đánh giá.");
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DialogComponent
      open={open}
      onClose={onClose}
      title="QUẢN LÝ ĐÁNH GIÁ SẢN PHẨM"
      sx={{ maxWidth: "550px", width: "100%" }}
      sxTitle={{ marginBottom: "16px", paddingBottom: "16px", borderBottom: "1px solid #E5E7EB" }}
      sxContent={{ width: "100%", maxHeight: "70vh", overflowY: "auto", scrollbarWidth: "none" }}
    >
      {isLoading ? (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#6B7280" }}>Đang tải đánh giá sản phẩm...</Typography>
        </Box>
      ) : reviews.length === 0 ? (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#6B7280" }}>Chưa có đánh giá nào cho đơn hàng này.</Typography>
        </Box>
      ) : (
        <StackAlignCenter sx={{ width: "100%" }} onClick={(event) => event.stopPropagation()}>
          <Stack sx={{ width: "100%", gap: 2 }}>
            {reviews.map((review, index) => {
              const orderItem = orderItemsByProductId.get(review.productId);
              const isEditing = editingId === review.id;
              return (
                <Stack
                  key={review.id}
                  sx={{
                    gap: "16px",
                    paddingBottom: index === reviews.length - 1 ? 0 : "16px",
                    borderBottom: index === reviews.length - 1 ? "none" : "1px solid #F1F5F9",
                  }}
                >
                  <StackRowAlignCenterJustBetween sx={{ alignItems: "flex-start", gap: "16px" }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      {orderItem ? (
                        <MyAccountOrderProductSummary item={orderItem} />
                      ) : (
                        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#0A0A0A" }}>
                          Sản phẩm không còn hiển thị trong đơn hàng.
                        </Typography>
                      )}
                    </Box>
                    <StackRowAlignCenter sx={{ gap: "8px", flexShrink: 0 }}>
                      <Typography
                        sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "#2563EB", cursor: "pointer" }}
                        onClick={() => startEdit(review)}
                      >
                        Sửa
                      </Typography>
                      <Typography
                        sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "#EF4444", cursor: "pointer" }}
                        onClick={() => void removeReview(review.id)}
                      >
                        Xóa
                      </Typography>
                    </StackRowAlignCenter>
                  </StackRowAlignCenterJustBetween>

                  {isEditing ? (
                    <Stack sx={{ gap: "12px" }}>
                      <StackRowAlignCenter sx={{ gap: "8px", justifyContent: "center", width: "100%" }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Box key={star} onClick={() => setDraft((prev) => ({ ...prev, rating: star }))} sx={{ cursor: "pointer", lineHeight: 0 }}>
                            <Star01
                              size={28}
                              fill={star <= draft.rating ? "#DDFC46" : "#F3F3F6"}
                              color={star <= draft.rating ? "#2C3E50" : "#F3F3F6"}
                              strokeWidth={1}
                            />
                          </Box>
                        ))}
                      </StackRowAlignCenter>
                      <TextFieldComponent label="Điểm nổi bật" value={draft.headline} onValueChange={(v) => setDraft((p) => ({ ...p, headline: v }))} />
                      <TextFieldComponent
                        label="Chi tiết đánh giá"
                        value={draft.comment}
                        onValueChange={(v) => setDraft((p) => ({ ...p, comment: v }))}
                        multiline
                        rows={3}
                      />
                      <StackRowAlignCenterJustBetween>
                        <Typography sx={{ fontSize: "14px", color: "#27251F" }}>Đánh giá ẩn danh</Typography>
                        <Switch checked={draft.isAnonymous} onChange={(_, checked) => setDraft((p) => ({ ...p, isAnonymous: checked }))} />
                      </StackRowAlignCenterJustBetween>
                      <StackRowAlignCenter sx={{ gap: "8px" }}>
                        <ButtonComponent content="Lưu" loading={busyId === review.id} onClick={() => void saveEdit(review.id)} />
                        <ButtonComponent content="Hủy" variant="outlined" onClick={() => setEditingId(null)} />
                      </StackRowAlignCenter>
                    </Stack>
                  ) : (
                    <Stack sx={{ gap: "8px" }}>
                      <StackRowAlignCenter sx={{ gap: "8px", justifyContent: "center", width: "100%" }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Box key={star} sx={{ lineHeight: 0 }}>
                            <Star01
                              size={28}
                              fill={star <= review.rating ? "#DDFC46" : "#F3F3F6"}
                              color={star <= review.rating ? "#2C3E50" : "#F3F3F6"}
                              strokeWidth={1}
                            />
                          </Box>
                        ))}
                      </StackRowAlignCenter>
                      {review.headline ? (
                        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.semiBold, color: "#0A0A0A" }}>{review.headline}</Typography>
                      ) : null}
                      {review.comment ? (
                        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: "#0A0A0A", whiteSpace: "pre-wrap" }}>
                          {review.comment}
                        </Typography>
                      ) : null}
                    </Stack>
                  )}

                  <ReviewThread
                    reviewId={review.id}
                    replies={review.replies ?? []}
                    canCustomerReply={review.canCustomerReply}
                    onChanged={refresh}
                  />
                </Stack>
              );
            })}
          </Stack>
        </StackAlignCenter>
      )}
    </DialogComponent>
  );
};

export default ProductReviewDialogList;
