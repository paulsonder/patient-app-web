import { Box, Chip, Stack, Typography } from "@mui/material";
import { Science } from "../components/icons";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useResources, useSource } from "../session";
import { byDateDesc, formatDate, isLab, toResult, type ResultVM } from "../fhir/mappers";
import { bidi, Card, ListCard, LoadingRows, Note, Page, QueryState, Row, SectionTitle, StatusChip } from "../components/ui";
import TrendChart from "../components/TrendChart";
import { t } from "../i18n";

const QUERY = "category=laboratory&_sort=-date&_count=100";

function useLabResults() {
  return useResources<fhir4.Observation, ResultVM>("Observation", toResult, { query: QUERY, filter: isLab });
}

export function Results() {
  const source = useSource();
  const navigate = useNavigate();
  const q = useLabResults();
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  return (
    <Page title={t("Lab results")} back>
      <Stack direction="row" spacing={1}>
        <Chip label={t("All")} color={!onlyFlagged ? "secondary" : "default"} variant={!onlyFlagged ? "filled" : "outlined"} onClick={() => setOnlyFlagged(false)} />
        <Chip label={t("Out of range")} color={onlyFlagged ? "secondary" : "default"} variant={onlyFlagged ? "filled" : "outlined"} onClick={() => setOnlyFlagged(true)} />
      </Stack>
      <QueryState q={q} what={t("Lab results")} icon={<Science />} provider={source.provider.name}>
        {(items) => {
          const groups = new Map<string, ResultVM[]>();
          for (const r of items.filter((r) => !onlyFlagged || r.tone === "error").sort(byDateDesc)) {
            const key = r.date + (r.lab ? ` · ${r.lab}` : "");
            groups.set(key, [...(groups.get(key) ?? []), r]);
          }
          return [...groups.entries()].map(([g, rows]) => (
            <Stack key={g} spacing={2}>
              <SectionTitle>{g}</SectionTitle>
              <ListCard label={g}>
                {rows.map((r) => (
                  <Row key={r.id} title={r.name} subtitle={r.display} trailing={r.flag ? <StatusChip tone={r.tone} label={r.flag} /> : undefined} onClick={() => navigate(`/health/results/${encodeURIComponent(r.code)}`)} />
                ))}
              </ListCard>
            </Stack>
          ));
        }}
      </QueryState>
    </Page>
  );
}

/** Low-to-high runs left to right in every language, like the trend chart and the numbers themselves. */
function RangeBar({ value, low, high }: { value: number; low?: number; high?: number }) {
  const theme = useTheme();
  const r = theme.roles;
  // The right-to-left style cache mirrors left/right, so name the opposite side there to keep the bar unmirrored.
  const [start, startMargin] = theme.direction === "rtl" ? (["right", "mr"] as const) : (["left", "ml"] as const);
  const lo = Math.min(value, low ?? value) * 0.75;
  const hi = Math.max(value, high ?? value) * 1.25;
  const pct = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <Box sx={{ position: "relative", height: 20 }} aria-hidden>
      <Box sx={{ position: "absolute", top: 6, left: 0, right: 0, height: 8, borderRadius: 4, bgcolor: r.surfaceContainerHighest }} />
      {(low !== undefined || high !== undefined) && (
        <Box sx={{ position: "absolute", top: 6, height: 8, borderRadius: 4, bgcolor: r.secondary, opacity: 0.45, [start]: pct(low ?? lo), width: `calc(${pct(high ?? hi)} - ${pct(low ?? lo)})` }} />
      )}
      <Box sx={{ position: "absolute", top: 2, width: 16, height: 16, [startMargin]: "-8px", borderRadius: "50%", bgcolor: r.error, border: `2px solid ${r.surface}`, [start]: pct(value) }} />
    </Box>
  );
}

export function ResultDetail() {
  const { code = "" } = useParams();
  const source = useSource();
  const q = useLabResults();
  if (q.isPending) return <Page title={t("Result")} back><LoadingRows /></Page>;
  const history = (q.data?.items ?? []).filter((r) => r.code === decodeURIComponent(code)).sort(byDateDesc);
  const latest = history[0];
  if (!latest) return <Page title={t("Result")} back><Typography color="text.secondary">{t("This result isn’t available.")}</Typography></Page>;
  const points = history
    .filter((h) => h.value !== null)
    .slice(0, 12)
    .reverse()
    .map((h) => ({ label: formatDate(h.rawDate, { month: "short", year: "2-digit" }), value: h.value as number, text: h.valueText }));
  return (
    <Page title={latest.name} back>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Typography sx={{ fontSize: 36, lineHeight: "44px" }} {...bidi(latest.display)}>{latest.display}</Typography>
          {latest.flag && <StatusChip tone={latest.tone} label={latest.tone === "error" ? (latest.flagCode === "L" ? t("Below range") : t("Above range")) : latest.flag} />}
        </Stack>
        <Typography variant="body2" color="text.secondary">{latest.date}{latest.lab ? ` · ${latest.lab}` : ""}</Typography>
        {latest.value !== null && (latest.low !== undefined || latest.high !== undefined) && <RangeBar value={latest.value} low={latest.low} high={latest.high} />}
        {latest.range && <Typography variant="caption" color="text.secondary">{t("Typical range {range} · range from the lab", { range: latest.range })}</Typography>}
      </Stack>
      {points.length > 1 && (
        <Card title={t("Trend")}>
          <TrendChart points={points} low={latest.low} high={latest.high} unit={latest.unit} />
          <Typography variant="caption" color="text.secondary">{t("Shaded area shows the typical range from the lab. Ask your care team what this means for you.")}</Typography>
        </Card>
      )}
      <Card title={t("History")} flush>
        {history.map((h) => <Row key={h.id} title={h.date} trailing={<Stack direction="row" spacing={1} alignItems="center"><Typography variant="h5" component="span" {...bidi(h.display)}>{h.display}</Typography>{h.flag && <StatusChip tone={h.tone} label={h.flag} />}</Stack>} />)}
      </Card>
      <Note>{t("Results come from {provider}. They may appear here before your care team has discussed them with you.", { provider: source.provider.name })}</Note>
    </Page>
  );
}
