"use client";

import { AI_UI } from "@/components/ai/ai-ui.tokens";
import { Box, Stack, Typography } from "@mui/material";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import type { ReactNode } from "react";

type AiPageFrameProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** @deprecated kept optional for call-site compat; breadcrumb removed */
  currentLabel?: string;
  parent?: { label: string; href: string };
};

/** Compact frame — no breadcrumb / tall hero (upload + gen results stay above the fold). */
const AiPageFrame = ({ title, subtitle, children }: AiPageFrameProps) => (
  <Box sx={{ background: AI_UI.surface }}>
    <Box sx={{ maxWidth: "1392px", width: "100%", margin: "0 auto", padding: { xs: "12px 16px 56px", md: "16px 24px 64px" } }}>
      <Stack sx={{ gap: { xs: "14px", md: "18px" } }}>
        <Stack direction="row" sx={{ alignItems: "baseline", gap: 1.5, flexWrap: "wrap" }}>
          <Box sx={{ width: 28, height: 3, background: AI_UI.primary, borderRadius: 1, alignSelf: "center" }} />
          <Typography
            sx={{
              ...TYPOGRAPHY_STYLES.xl.bold,
              color: AI_UI.ink,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.muted, flex: "1 1 220px" }}>
              {subtitle}
            </Typography>
          ) : null}
        </Stack>
        {children}
      </Stack>
    </Box>
  </Box>
);

export default AiPageFrame;
