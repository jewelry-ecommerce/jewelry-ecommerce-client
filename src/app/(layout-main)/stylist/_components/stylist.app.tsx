"use client";

import AiPageFrame from "@/components/ai/ai-page-frame.component";
import AiPreferenceForm from "@/components/ai/ai-preference-form.component";
import { AI_UI } from "@/components/ai/ai-ui.tokens";
import { ButtonComponent } from "@/components/button/button.component";
import { useAppSelector } from "@/redux/hooks";
import { selectIsLogin } from "@/redux/slices/auth.slice";
import { AiApi } from "@/utils/api";
import { AI_BUDGET_SCOPE_ITEM } from "@/utils/api/ai/ai.constant";
import type { AiPreferenceValues, AiRecommendation, AiStylistResponse } from "@/utils/api/ai/ai.interface";
import { toStylistRequest } from "@/utils/api/ai/ai.mapper";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import { getErrorMessage } from "@/utils/helpers/axios";
import { Box, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import StylistResults from "./stylist-results.component";

type StylistStatus = "idle" | "loading" | "ready" | "empty" | "error";

const applyRecommendations = (response: AiStylistResponse) =>
  response.recommendations.length > 0 ? "ready" as const : "empty" as const;

const StylistApp = () => {
  const router = useRouter();
  const isLogin = useAppSelector(selectIsLogin);
  const submitLock = useRef(false);
  const [status, setStatus] = useState<StylistStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<AiStylistResponse | null>(null);
  const [prefs, setPrefs] = useState<AiPreferenceValues | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);

  const run = async (values: AiPreferenceValues) => {
    if (submitLock.current) return;
    submitLock.current = true;
    setStatus("loading");
    setErrorMessage("");
    setPrefs(values);
    try {
      const response = await AiApi.recommendStylist(toStylistRequest(values, AI_BUDGET_SCOPE_ITEM));
      setResult(response);
      setStatus(applyRecommendations(response));
    } catch (error) {
      setStatus("error");
      setErrorMessage(getErrorMessage(error) || "Không tạo được gợi ý. Vui lòng thử lại.");
    } finally {
      submitLock.current = false;
    }
  };

  const openDetail = async (item: AiRecommendation) => {
    if (openingId != null) return;
    setOpeningId(item.id);
    const href = await AiApi.resolveProductDetailPath(item.id, item.name, item.slug);
    router.push(href);
  };

  return (
    <AiPageFrame
      currentLabel="AI Stylist"
      title="AI Stylist"
      subtitle="Chọn dịp, phong cách và ngân sách — hệ thống gợi ý món đang bán phù hợp, không bịa hàng ngoài catalog."
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "minmax(240px, 0.9fr) minmax(0, 1.4fr)" },
          gap: { xs: "16px", md: "24px" },
          alignItems: "stretch",
        }}
      >
        <Stack
          sx={{
            gap: "16px",
            p: { xs: "20px", md: "28px" },
            borderRadius: "12px",
            background: AI_UI.primary,
            color: "#fff",
            minHeight: { md: 320 },
            justifyContent: "space-between",
          }}
        >
          <Stack sx={{ gap: "12px" }}>
            <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.medium, color: AI_UI.gold, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Gợi ý theo sở thích
            </Typography>
            <Typography sx={{ ...TYPOGRAPHY_STYLES.lg.semiBold, color: "#fff", lineHeight: 1.4 }}>
              Trả lời vài lựa chọn — nhận danh sách trang sức đang bán phù hợp với bạn.
            </Typography>
            <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: "rgba(255,255,255,0.82)", lineHeight: 1.6 }}>
              Muốn xem thử trên ảnh thật? Dùng AI Stylist thử ảnh ở góc phải màn hình.
            </Typography>
          </Stack>
          <ButtonComponent
            component={Link}
            href="/stylist-try-on"
            content="Thử với ảnh của bạn"
            variant="outlined"
            sx={{
              alignSelf: "flex-start",
              borderColor: "rgba(255,255,255,0.55)",
              color: "#fff",
              "&:hover": { borderColor: "#fff", background: "rgba(255,255,255,0.08)" },
            }}
          />
        </Stack>

        <AiPreferenceForm submitLabel="Xem gợi ý" submitting={status === "loading"} onSubmit={(values) => void run(values)} />
      </Box>

      {status === "loading" ? (
        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: AI_UI.muted }}>Đang tìm gợi ý phù hợp...</Typography>
      ) : null}
      {status === "empty" ? (
        <Typography sx={{ ...TYPOGRAPHY_STYLES.base.regular, color: AI_UI.soft }}>
          Chưa có sản phẩm phù hợp. Hãy đổi dịp hoặc ngân sách rồi thử lại.
        </Typography>
      ) : null}
      {status === "error" ? (
        <Stack sx={{ gap: "12px", maxWidth: 480 }}>
          <Typography color="error">{errorMessage}</Typography>
          <ButtonComponent
            content="Thử lại"
            disabled={!prefs}
            onClick={() => prefs && void run(prefs)}
            sx={{ alignSelf: "flex-start", backgroundColor: AI_UI.primary, "&:hover": { backgroundColor: AI_UI.primaryHover } }}
          />
        </Stack>
      ) : null}
      {status === "ready" && result ? (
        <StylistResults
          result={result}
          canFeedback={isLogin}
          onOpenDetail={(item) => void openDetail(item)}
        />
      ) : null}
    </AiPageFrame>
  );
};

export default StylistApp;
