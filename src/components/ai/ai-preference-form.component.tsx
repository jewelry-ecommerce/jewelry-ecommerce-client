"use client";

import { TextFieldComponent } from "@/components";
import { ButtonComponent } from "@/components/button/button.component";
import { AI_UI } from "@/components/ai/ai-ui.tokens";
import { AI_BUDGET_MAX, AI_BUDGET_MIN, AI_BUDGET_STEP, AI_OCCASIONS, AI_STYLES } from "@/utils/api/ai/ai.constant";
import type { AiPreferenceValues } from "@/utils/api/ai/ai.interface";
import { formatPrice } from "@/utils/constants/common.constant";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, MenuItem, Select, Slider, Stack, Typography } from "@mui/material";
import { Controller, useForm, type Control } from "react-hook-form";
import { AI_PREFERENCE_DEFAULTS, aiPreferenceSchema } from "./ai-preference.schema";

type AiPreferenceFormProps = {
  initialValues?: AiPreferenceValues;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (values: AiPreferenceValues) => void;
};

const fieldLabelSx = { ...TYPOGRAPHY_STYLES.sm.semiBold, color: AI_UI.ink };

const toggleStyle = (current: string[], style: string) =>
  current.includes(style) ? current.filter((item) => item !== style) : [...current, style];

const OccasionField = ({ control }: { control: Control<AiPreferenceValues> }) => (
  <Controller
    name="occasion"
    control={control}
    render={({ field, fieldState }) => (
      <Stack sx={{ gap: "8px" }}>
        <Typography sx={fieldLabelSx}>Dịp</Typography>
        <Select
          value={field.value}
          onChange={(event) => field.onChange(String(event.target.value))}
          displayEmpty
          sx={{
            height: 48,
            borderRadius: "8px",
            "& .MuiOutlinedInput-notchedOutline": { borderColor: AI_UI.border },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: AI_UI.primary },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: AI_UI.primary },
          }}
        >
          <MenuItem value="">Chọn dịp</MenuItem>
          {AI_OCCASIONS.map((occasion) => <MenuItem key={occasion} value={occasion}>{occasion}</MenuItem>)}
        </Select>
        {fieldState.error ? <Typography color="error">{fieldState.error.message}</Typography> : null}
      </Stack>
    )}
  />
);

const StyleField = ({ control }: { control: Control<AiPreferenceValues> }) => (
  <Controller
    name="styles"
    control={control}
    render={({ field }) => (
      <Stack sx={{ gap: "10px" }}>
        <Typography sx={fieldLabelSx}>Phong cách</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {AI_STYLES.map((style) => {
            const selected = field.value.includes(style);
            return (
              <Box
                key={style}
                component="button"
                type="button"
                onClick={() => field.onChange(toggleStyle(field.value, style))}
                aria-pressed={selected}
                sx={{
                  minHeight: 40,
                  px: 1.5,
                  borderRadius: "999px",
                  border: `1px solid ${selected ? AI_UI.primary : AI_UI.border}`,
                  background: selected ? AI_UI.primary : AI_UI.surface,
                  color: selected ? "#fff" : AI_UI.ink,
                  cursor: "pointer",
                  ...TYPOGRAPHY_STYLES.sm.medium,
                  "&:hover": {
                    borderColor: AI_UI.primary,
                    color: selected ? "#fff" : AI_UI.primary,
                  },
                }}
              >
                {style}
              </Box>
            );
          })}
        </Box>
      </Stack>
    )}
  />
);

const BudgetField = ({ control }: { control: Control<AiPreferenceValues> }) => (
  <Controller
    name="budget"
    control={control}
    render={({ field, fieldState }) => (
      <Stack sx={{ gap: "8px" }}>
        <Typography sx={fieldLabelSx}>Ngân sách: {formatPrice(field.value || AI_BUDGET_MIN)}</Typography>
        <Slider
          min={AI_BUDGET_MIN}
          max={AI_BUDGET_MAX}
          step={AI_BUDGET_STEP}
          value={field.value || AI_BUDGET_MIN}
          onChange={(_event, value) => field.onChange(Array.isArray(value) ? value[0] : value)}
          sx={{
            color: AI_UI.primary,
            "& .MuiSlider-thumb": { width: 18, height: 18 },
          }}
        />
        <TextFieldComponent
          label="Ngân sách (đ)"
          type="number"
          value={String(field.value || "")}
          onValueChange={(next) => field.onChange(next.trim() ? Number(next) : AI_BUDGET_MIN)}
          error={fieldState.error?.message}
        />
      </Stack>
    )}
  />
);

const AiPreferenceForm = ({ initialValues, submitLabel, submitting, onSubmit }: AiPreferenceFormProps) => {
  const { control, handleSubmit } = useForm<AiPreferenceValues>({
    resolver: zodResolver(aiPreferenceSchema),
    defaultValues: initialValues ?? AI_PREFERENCE_DEFAULTS,
  });

  return (
    <Stack
      component="form"
      onSubmit={handleSubmit(onSubmit)}
      sx={{
        gap: "20px",
        width: "100%",
        height: "100%",
        border: `1px solid ${AI_UI.border}`,
        borderRadius: "12px",
        background: AI_UI.surface,
        boxShadow: "0 10px 30px rgba(27, 31, 34, 0.06)",
        p: { xs: "16px", sm: "20px", md: "24px" },
      }}
    >
      <OccasionField control={control} />
      <StyleField control={control} />
      <BudgetField control={control} />
      <Controller
        name="recipient"
        control={control}
        render={({ field, fieldState }) => (
          <TextFieldComponent label="Người nhận (không bắt buộc)" value={field.value} onValueChange={field.onChange} error={fieldState.error?.message} />
        )}
      />
      <ButtonComponent
        type="submit"
        content={submitLabel}
        loading={submitting}
        disabled={submitting}
        sx={{
          alignSelf: { xs: "stretch", sm: "flex-start" },
          minWidth: { sm: 180 },
          backgroundColor: AI_UI.primary,
          "&:hover": { backgroundColor: AI_UI.primaryHover },
        }}
      />
    </Stack>
  );
};

export default AiPreferenceForm;
