"use client";

import AiPageFrame from "@/components/ai/ai-page-frame.component";
import { AI_UI } from "@/components/ai/ai-ui.tokens";
import { CdnImage, TextFieldComponent } from "@/components";
import { ButtonComponent } from "@/components/button/button.component";
import ProductZoomComponent from "@/components/product/product-zoom/product-zoom.component";
import { useProductDefaultImage } from "@/components/providers.component";
import { AiApi } from "@/utils/api";
import type { AiTryOnResponse, AiTryOnVariant } from "@/utils/api/ai/ai.interface";
import { normalizeCdnMediaUrl } from "@/utils/cdn/cdn-media.util";
import { formatPrice } from "@/utils/constants/common.constant";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import { getErrorMessage } from "@/utils/helpers/axios";
import { Box, Stack, Typography } from "@mui/material";
import { Image01 } from "@untitledui/icons";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { useMemo, useRef, useState } from "react";
import Stylist3dViewerDialog from "./stylist-3d-viewer.dialog";

type Status = "idle" | "loading" | "ready" | "rejected" | "error";

const ACCEPT = "image/jpeg,image/png";
const MAX_BYTES = 5 * 1024 * 1024;

const STEPS = [
  { step: "01", title: "Tải ảnh vùng đeo", detail: "Ảnh rõ, đủ sáng — tay, cổ tay, cổ hoặc tai." },
  { step: "02", title: "AI gợi ý từ hàng đang bán", detail: "Hệ thống nhận diện vùng đeo và đề xuất vài món trong catalog." },
  { step: "03", title: "Xem ảnh AI, xoay 3D & mua", detail: "Ảnh minh họa AI + nút Xem 3D (model sản phẩm). Mua vẫn qua trang sản phẩm." },
];

const REGIONS = [
  { label: "Nhẫn", hint: "Ngón tay" },
  { label: "Lắc tay", hint: "Cổ tay" },
  { label: "Vòng tay", hint: "Cổ tay" },
  { label: "Khuyên tai", hint: "Tai" },
  { label: "Dây chuyền", hint: "Cổ" },
  { label: "Charm", hint: "Phụ kiện" },
];

const CONTROL_HEIGHT = 50;

const VariantCard = ({
  item,
  onOpenZoom,
  onOpen3d,
}: {
  item: AiTryOnVariant;
  onOpenZoom: () => void;
  onOpen3d: () => void;
}) => {
  const fallback = useProductDefaultImage();
  const href = item.productSlug
    ? `/san-pham/${item.productSlug}`
    : `/tim-kiem?query=${encodeURIComponent(item.productName)}`;
  const imageSrc = item.tryOnImageUrl || item.productThumbnailUrl || fallback;
  return (
    <Stack
      sx={{
        border: `1px solid ${AI_UI.border}`,
        borderRadius: "12px",
        gap: "12px",
        p: "12px",
        height: "100%",
        background: AI_UI.surface,
        "&:hover": { borderColor: AI_UI.primary, boxShadow: "0 8px 24px rgba(44, 88, 72, .08)" },
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={onOpenZoom}
        aria-label={`Xem phóng to ${item.productName}`}
        sx={{
          position: "relative",
          aspectRatio: "1 / 1",
          background: AI_UI.surfaceMuted,
          border: 0,
          borderRadius: "8px",
          p: 0,
          cursor: "url('/images/icons/icon-zoom.svg'), zoom-in",
          overflow: "hidden",
          display: "block",
          width: "100%",
          "&:hover": { opacity: 0.96 },
        }}
      >
        <CdnImage
          as="next"
          src={imageSrc}
          alt={item.productName}
          fill
          sizes="(max-width: 600px) 100vw, 320px"
          style={{ objectFit: "cover" }}
        />
      </Box>
      <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.medium, color: AI_UI.soft }}>{item.styleLabel}</Typography>
      <Typography sx={{ ...TYPOGRAPHY_STYLES.base.semiBold, color: AI_UI.ink }}>{item.productName}</Typography>
      <Typography sx={{ ...TYPOGRAPHY_STYLES.base.medium, color: AI_UI.primary }}>
        {item.price == null ? "Chưa có giá" : formatPrice(item.price)}
      </Typography>
      <Stack direction="row" sx={{ gap: "8px", mt: "auto" }}>
        {item.model3dUrl ? (
          <ButtonComponent
            variant="outlined"
            content="Xem 3D"
            onClick={onOpen3d}
            sx={{ flex: 1, borderColor: AI_UI.primary, color: AI_UI.primary }}
          />
        ) : null}
        <ButtonComponent
          component={Link}
          href={href}
          variant="outlined"
          content="Mua"
          sx={{ flex: 1, borderColor: AI_UI.primary, color: AI_UI.primary }}
        />
      </Stack>
    </Stack>
  );
};

const UploadZone = ({ preview, onOpen }: { preview: string | null; onOpen: () => void }) => (
  <Box
    component="button"
    type="button"
    onClick={onOpen}
    sx={{
      border: `1.5px dashed ${AI_UI.border}`,
      borderRadius: "12px",
      background: preview ? AI_UI.surface : AI_UI.surfaceMuted,
      width: "100%",
      minHeight: { xs: 168, md: 220 },
      cursor: "pointer",
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      px: 2,
      py: 3,
      transition: "border-color .15s ease, background .15s ease",
      "&:hover": { borderColor: AI_UI.primary, background: preview ? AI_UI.surface : "#F0F4F2" },
    }}
  >
    {preview ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={preview}
        alt="Ảnh đã chọn"
        style={{ width: "100%", height: "100%", objectFit: "contain", position: "absolute", inset: 0, background: AI_UI.surfaceMuted }}
      />
    ) : (
      <>
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: AI_UI.surface,
            border: `1px solid ${AI_UI.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Image01 size={24} color={AI_UI.primary} />
        </Box>
        <Typography sx={{ ...TYPOGRAPHY_STYLES.md.medium, color: AI_UI.ink }}>Chọn ảnh để AI Stylist</Typography>
        <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.muted, textAlign: "center", maxWidth: 320 }}>
          JPEG / PNG · tối đa 5MB
        </Typography>
      </>
    )}
  </Box>
);

/** Compact tips — avoid pushing gen results below the fold. */
const GuideStrip = () => (
  <Stack
    sx={{
      gap: "10px",
      border: `1px solid ${AI_UI.border}`,
      borderRadius: "10px",
      background: AI_UI.surfaceMuted,
      p: { xs: "12px", md: "14px" },
    }}
  >
    <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: { xs: "8px", sm: "16px" }, flexWrap: "wrap" }}>
      {STEPS.map((item) => (
        <Typography key={item.step} sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.soft, flex: "1 1 160px" }}>
          <Box component="span" sx={{ color: AI_UI.primary, fontWeight: 600, mr: 0.75 }}>{item.step}</Box>
          {item.title}
        </Typography>
      ))}
    </Stack>
    <Stack direction="row" sx={{ gap: "8px", flexWrap: "wrap" }}>
      {REGIONS.map((region) => (
        <Box
          key={region.label}
          sx={{
            px: 1.25,
            py: 0.5,
            borderRadius: "999px",
            border: `1px solid ${AI_UI.border}`,
            background: AI_UI.surface,
            ...TYPOGRAPHY_STYLES.sm.medium,
            color: AI_UI.ink,
          }}
        >
          {region.label}
          <Box component="span" sx={{ color: AI_UI.muted, fontWeight: 400 }}> · {region.hint}</Box>
        </Box>
      ))}
    </Stack>
    <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.muted }}>
      Ảnh chỉ để hình dung khi đeo. Khi mua, bạn nhận đúng sản phẩm đang bán trên website.
    </Typography>
  </Stack>
);

const StylistTryOnApp = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const fallback = useProductDefaultImage();
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [styleHint, setStyleHint] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<AiTryOnResponse | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [viewer3d, setViewer3d] = useState<AiTryOnVariant | null>(null);

  const zoomImages = useMemo(() => {
    if (!result?.variants.length) return [];
    return result.variants.map((item) =>
      normalizeCdnMediaUrl(item.tryOnImageUrl || item.productThumbnailUrl || fallback) || fallback,
    );
  }, [result, fallback]);

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!next) return;
    if (!ACCEPT.split(",").includes(next.type)) {
      setStatus("error");
      setMessage("Chỉ hỗ trợ ảnh jpeg hoặc png");
      return;
    }
    if (next.size > MAX_BYTES) {
      setStatus("error");
      setMessage("Ảnh vượt quá 5MB");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setResult(null);
    setStatus("idle");
    setMessage("");
  };

  const run = async () => {
    if (!file || status === "loading") return;
    setStatus("loading");
    setMessage("");
    try {
      const response = await AiApi.tryOnStylist(file, styleHint);
      setResult(response);
      if (!response.ok || response.variants.length === 0) {
        setStatus("rejected");
        setMessage(response.message || "Không tạo được mẫu từ ảnh này");
        return;
      }
      setStatus("ready");
    } catch (error) {
      setStatus("error");
      setMessage(getErrorMessage(error) || "Không gọi được AI Stylist");
    }
  };

  return (
    <AiPageFrame
      title="AI Stylist"
      subtitle="Tải ảnh vùng muốn đeo trang sức, hệ thống gợi ý vài món đang bán và tạo ảnh xem thử trước khi mua."
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.35fr) minmax(260px, 0.75fr)" },
          gap: { xs: "12px", md: "16px" },
          alignItems: "start",
        }}
      >
        <Stack
          sx={{
            gap: "12px",
            border: `1px solid ${AI_UI.border}`,
            borderRadius: "12px",
            p: { xs: "12px", md: "16px" },
            background: AI_UI.surface,
          }}
        >
          <UploadZone preview={preview} onOpen={() => inputRef.current?.click()} />
          <Box component="input" ref={inputRef} type="file" accept={ACCEPT} onChange={onPick} sx={{ display: "none" }} />
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: "10px", alignItems: { sm: "flex-end" } }}>
            <Box sx={{ flex: 1, minWidth: 0, height: CONTROL_HEIGHT }}>
              <TextFieldComponent
                label="Phong cách (tuỳ chọn)"
                value={styleHint}
                onValueChange={setStyleHint}
                sx={{ height: CONTROL_HEIGHT }}
              />
            </Box>
            {preview ? (
              <ButtonComponent
                content="Đổi ảnh"
                variant="outlined"
                size="medium"
                onClick={() => inputRef.current?.click()}
                sx={{
                  borderColor: AI_UI.primary,
                  color: AI_UI.primary,
                  flexShrink: 0,
                  height: CONTROL_HEIGHT,
                  minHeight: CONTROL_HEIGHT,
                  minWidth: 112,
                }}
              />
            ) : null}
            <ButtonComponent
              variant="contained"
              size="medium"
              disabled={!file || status === "loading"}
              loading={status === "loading"}
              onClick={() => void run()}
              content={status === "loading" ? "Đang tạo..." : "Xem mẫu gợi ý"}
              sx={{
                flexShrink: 0,
                minWidth: { sm: 168 },
                height: CONTROL_HEIGHT,
                minHeight: CONTROL_HEIGHT,
                backgroundColor: AI_UI.primary,
                "&:hover": { backgroundColor: AI_UI.primaryHover },
              }}
            />
          </Stack>
          {(status === "error" || status === "rejected") && message ? (
            <Typography color="error" sx={{ ...TYPOGRAPHY_STYLES.base.regular }}>{message}</Typography>
          ) : null}
        </Stack>

        {status === "idle" || status === "error" || status === "rejected" ? (
          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <GuideStrip />
          </Box>
        ) : null}
      </Box>

      {(status === "idle" || status === "error" || status === "rejected") ? (
        <Box sx={{ display: { xs: "block", md: "none" } }}>
          <GuideStrip />
        </Box>
      ) : null}

      {status === "loading" ? (
        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: AI_UI.muted }}>
          Đang nhận diện vùng đeo và tạo mẫu minh họa...
        </Typography>
      ) : null}

      {status === "ready" && result ? (
        <Stack sx={{ gap: "12px" }}>
          <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.muted }}>
            {result.disclaimer || "Ảnh chỉ để hình dung khi đeo. Khi mua, bạn nhận đúng sản phẩm đang bán trên website."}
          </Typography>
          <Typography sx={{ ...TYPOGRAPHY_STYLES.base.semiBold, color: AI_UI.ink }}>{result.variants.length} mẫu gợi ý</Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" },
              gap: { xs: "12px", md: "14px" },
            }}
          >
            {result.variants.map((item, index) => (
              <VariantCard
                key={`${item.productId}-${item.style}`}
                item={item}
                onOpenZoom={() => {
                  setZoomIndex(index);
                  setZoomOpen(true);
                }}
                onOpen3d={() => setViewer3d(item)}
              />
            ))}
          </Box>
        </Stack>
      ) : null}

      <ProductZoomComponent
        isOpen={zoomOpen && zoomImages.length > 0}
        onClose={() => setZoomOpen(false)}
        initialIndex={zoomIndex}
        productName={result?.variants[zoomIndex]?.productName || "Ảnh AI Stylist"}
        images={zoomImages}
      />

      <Stylist3dViewerDialog
        open={Boolean(viewer3d)}
        onClose={() => setViewer3d(null)}
        productName={viewer3d?.productName || "Sản phẩm"}
        modelUrl={viewer3d?.model3dUrl}
      />
    </AiPageFrame>
  );
};

export default StylistTryOnApp;
