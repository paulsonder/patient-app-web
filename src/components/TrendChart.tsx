import { Box, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { t } from "../i18n";
import { decimalsOf, formatNumber } from "../fhir/numbers";

/** `value` is exact and places the point; `text` is the rounded value written above it. */
interface Point { label: string; value: number; text?: string }

/** Line chart of one result over time, with the lab's typical range shaded. */
export default function TrendChart({ points, low, high, unit, height = 200 }: { points: Point[]; low?: number; high?: number; unit: string; height?: number }) {
  const theme = useTheme();
  const r = theme.roles;
  const narrow = useMediaQuery(theme.breakpoints.down("sm"));
  const W = narrow ? 360 : 600;
  const H = height;
  const padL = 36, padR = 16, padT = 24, padB = 28;
  const values = points.map((p) => p.value).concat(low ?? [], high ?? []);
  const min = Math.floor(Math.min(...values) - 0.5);
  const max = Math.ceil(Math.max(...values) + 0.5);
  const y = (v: number) => padT + ((max - v) / (max - min || 1)) * (H - padT - padB);
  const x = (i: number) => padL + 12 + (points.length === 1 ? 0 : (i * (W - padL - padR - 24)) / (points.length - 1));
  const ticks = [max, (max + min) / 2, min].map((t) => Math.round(t * 10) / 10);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const bandTop = high !== undefined ? y(high) : padT;
  const bandBottom = low !== undefined ? y(low) : H - padB;
  const last = points.length - 1;
  return (
    <Box component="figure" dir="ltr" sx={{ m: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${t("Trend")}: ${points.map((p) => `${p.label} ${p.text ?? p.value} ${unit}`).join(", ")}`}>
        {(low !== undefined || high !== undefined) && (
          <rect x={padL} y={bandTop} width={W - padL - padR} height={Math.max(0, bandBottom - bandTop)} fill={r.secondaryContainer} opacity={0.6} />
        )}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={r.outlineVariant} />
            <text x={4} y={y(t) + 4} fontSize={11} fill={r.onSurfaceVariant}>{formatNumber(t, decimalsOf(t))}</text>
          </g>
        ))}
        <path d={path} fill="none" stroke={r.primary} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r={i === last ? 6 : 4} fill={i === last ? r.error : r.primary} stroke={r.surfaceContainerLow} strokeWidth={2} />
            <text x={x(i)} y={y(p.value) - 12} fontSize={12} textAnchor="middle" fill={i === last ? r.onSurface : r.onSurfaceVariant} fontWeight={i === last ? 600 : 400}>{p.text ?? formatNumber(p.value, decimalsOf(p.value))}</text>
            <text x={x(i)} y={H - 8} fontSize={11} textAnchor="middle" fill={r.onSurfaceVariant}>{p.label}</text>
          </g>
        ))}
      </svg>
    </Box>
  );
}
