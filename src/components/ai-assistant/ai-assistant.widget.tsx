"use client";

import { CdnImage } from "@/components";
import { useProductDefaultImage } from "@/components/providers.component";
import type { AssistantCard } from "@/components/ai-assistant/assistant-ask";
import type { AssistantTranscriptTurn } from "@/components/ai-assistant/assistant-transcript.storage";
import { useAssistantConversation } from "@/components/ai-assistant/use-assistant-conversation";
import { AI_UI } from "@/components/ai/ai-ui.tokens";
import { formatPrice } from "@/utils/constants/common.constant";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import { Box, Stack, Typography } from "@mui/material";
import type { ChangeEvent } from "react";
import { MessageChatCircle, Stars01, XClose } from "@untitledui/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Turn = AssistantTranscriptTurn;

const fabBase = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 999,
  textDecoration: "none",
  cursor: "pointer",
  border: 0,
  minHeight: 44,
  transition: "background-color .15s ease, box-shadow .15s ease, transform .15s ease",
  "&:active": { transform: "scale(0.98)" },
} as const;

const AssistantCards = ({ cards }: { cards: AssistantCard[] }) => {
  const fallback = useProductDefaultImage();
  return (
    <Stack sx={{ gap: "8px", mt: 1 }}>
      {cards.map((card) => (
        <Link key={card.id} href={card.href} style={{ display: "flex", gap: 8, color: "inherit", textDecoration: "none" }}>
          <Box sx={{ position: "relative", width: 56, height: 56, flexShrink: 0, borderRadius: "6px", overflow: "hidden" }}>
            <CdnImage as="next" src={card.image || fallback} alt={card.name} fill sizes="56px" style={{ objectFit: "cover" }} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{card.name}</Typography>
            <Typography sx={{ fontSize: 12, color: AI_UI.soft }}>{card.price == null ? "Chưa có giá" : formatPrice(card.price)}</Typography>
          </Box>
        </Link>
      ))}
    </Stack>
  );
};

const TurnBubble = ({ turn }: { turn: Turn }) => (
  <Box
    sx={{
      alignSelf: turn.role === "user" ? "flex-end" : "flex-start",
      maxWidth: "90%",
      background: turn.role === "user" ? AI_UI.primary : AI_UI.surfaceMuted,
      color: turn.role === "user" ? "#fff" : AI_UI.ink,
      px: 1.5,
      py: 1,
      borderRadius: turn.role === "user" ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
    }}
  >
    <Typography sx={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{turn.text}</Typography>
    {turn.cards && turn.cards.length > 0 ? <AssistantCards cards={turn.cards} /> : null}
    {turn.setPath ? <Link href={turn.setPath}>Xem các món để thêm vào giỏ</Link> : null}
  </Box>
);

const MessageList = ({ turns, busy }: { turns: Turn[]; busy: boolean }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [turns, busy]);
  return (
    <Stack sx={{ flex: 1, overflow: "auto", gap: "12px", p: 2 }}>
      {turns.map((turn, index) => <TurnBubble key={`${turn.role}-${index}`} turn={turn} />)}
      {busy ? <Typography sx={{ fontSize: 13, color: AI_UI.muted }}>Shop đang xem sản phẩm...</Typography> : null}
      <Box ref={bottomRef} />
    </Stack>
  );
};

const AssistantPanel = ({
  turns,
  busy,
  onSend,
  onClose,
  offsetBottom,
}: {
  turns: Turn[];
  busy: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
  offsetBottom: number;
}) => {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const submit = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    onSend(text);
  };
  return (
    <Stack
      sx={{
        position: "fixed",
        right: { xs: 12, sm: 16 },
        bottom: offsetBottom,
        zIndex: 1100,
        width: { xs: "calc(100vw - 24px)", sm: 360 },
        height: { xs: "min(480px, calc(100vh - 140px))", sm: 480 },
        background: AI_UI.surface,
        border: `1px solid ${AI_UI.border}`,
        borderRadius: "12px",
        overflow: "hidden",
        boxShadow: "0 16px 48px rgba(28, 48, 40, .18)",
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", px: 2, py: 1.5, background: AI_UI.primary, color: "#fff" }}>
        <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Tư vấn mua hàng</Typography>
        <Box
          component="button"
          type="button"
          aria-label="Đóng khung tư vấn"
          onClick={onClose}
          sx={{ color: "#fff", background: "transparent", border: 0, cursor: "pointer", minWidth: 44, minHeight: 44, display: "grid", placeItems: "center" }}
        >
          <XClose size={18} />
        </Box>
      </Stack>
      <MessageList turns={turns} busy={busy} />
      <Stack direction="row" component="form" onSubmit={(event) => { event.preventDefault(); submit(); }} sx={{ gap: 1, p: 1.5, borderTop: `1px solid ${AI_UI.border}` }}>
        <Box
          component="input"
          ref={inputRef}
          value={draft}
          aria-label="Câu hỏi của bạn"
          placeholder="Nhập nội dung cần hỗ trợ"
          onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
          sx={{ flex: 1, border: `1px solid ${AI_UI.border}`, borderRadius: "8px", px: 1.25, height: 44, fontSize: 14 }}
        />
        <Box
          component="button"
          type="submit"
          disabled={busy || draft.trim().length === 0}
          sx={{
            px: 1.75,
            minHeight: 44,
            background: AI_UI.primary,
            color: "#fff",
            border: 0,
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 600,
            opacity: busy || draft.trim().length === 0 ? 0.5 : 1,
          }}
        >
          Gửi
        </Box>
      </Stack>
    </Stack>
  );
};

const AiAssistantWidget = () => {
  const [open, setOpen] = useState(false);
  const { turns, busy, send } = useAssistantConversation();
  const pathname = usePathname();
  const onTryOnPage = pathname?.startsWith("/stylist-try-on") ?? false;
  const panelBottom = onTryOnPage ? 80 : 128;

  return (
    <>
      {open ? (
        <AssistantPanel
          turns={turns}
          busy={busy}
          onSend={(text) => void send(text)}
          onClose={() => setOpen(false)}
          offsetBottom={panelBottom}
        />
      ) : null}
      <Stack
        direction="column"
        sx={{
          position: "fixed",
          right: { xs: 12, sm: 16 },
          bottom: { xs: "max(12px, env(safe-area-inset-bottom))", sm: 16 },
          zIndex: 1100,
          gap: 1,
          alignItems: "flex-end",
        }}
      >
        {!onTryOnPage ? (
          <Box
            component={Link}
            href="/stylist-try-on"
            aria-label="Mở AI Stylist"
            title="AI Stylist"
            sx={{
              ...fabBase,
              gap: 0.75,
              background: AI_UI.primary,
              color: "#fff",
              boxShadow: "0 8px 24px rgba(44, 88, 72, .28)",
              height: 44,
              px: { xs: 1.25, sm: 1.75 },
              ...TYPOGRAPHY_STYLES.sm.medium,
              "&:hover": { background: AI_UI.primaryHover },
            }}
          >
            <Stars01 size={16} />
            <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>AI Stylist</Box>
            <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>Stylist</Box>
          </Box>
        ) : null}
        <Box
          component="button"
          type="button"
          aria-label="Mở khung tư vấn"
          onClick={() => setOpen((value) => !value)}
          sx={{
            ...fabBase,
            gap: 0.75,
            background: AI_UI.surface,
            color: AI_UI.ink,
            border: `1px solid ${AI_UI.border}`,
            boxShadow: "0 6px 18px rgba(27, 31, 34, .12)",
            height: 44,
            px: { xs: 1.25, sm: 1.75 },
            ...TYPOGRAPHY_STYLES.sm.medium,
            "&:hover": { borderColor: AI_UI.primary, color: AI_UI.primary },
          }}
        >
          <MessageChatCircle size={16} />
          Tư vấn
        </Box>
      </Stack>
    </>
  );
};

export default AiAssistantWidget;
