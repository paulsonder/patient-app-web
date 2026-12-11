import { useEffect, useState } from "react";
import { Box, Button, List, Stack, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Assignment, Download, Language, Medication, Print, Science, Vaccines, Warning } from "../components/icons";
import { Card, EmptyState, IconBubble, LoadingRows, Note, Row, StatusChip } from "../components/ui";
import LanguageMenu from "../components/LanguageMenu";
import { decodeSummary, toIpsBundle, type Summary } from "../ips/summary";
import { formatDate, MED_STATUS, type Tone } from "../fhir/mappers";
import { formatSharedResult } from "../fhir/numbers";
import { t } from "../i18n";

const SEX: Record<string, string> = { male: "Sex: male", female: "Sex: female", other: "Sex: other", unknown: "Sex: unknown" };
const FLAG: Record<string, [string, Tone]> = { H: ["High", "error"], HH: ["High", "error"], L: ["Low", "error"], LL: ["Low", "error"], A: ["Abnormal", "error"], N: ["Normal", "success"] };

function Section({ title, icon, empty, children }: { title: string; icon: React.ReactNode; empty: boolean; children: React.ReactNode }) {
  return (
    <Card title={title} flush>
      {empty ? (
        <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 2, py: 1.5 }}>
          <IconBubble icon={icon} />
          <Typography color="text.secondary">{t("No information shared.")}</Typography>
        </Stack>
      ) : (
        <List disablePadding>{children}</List>
      )}
    </Card>
  );
}

/**
 * What a healthcare provider sees after scanning a patient's QR code: the patient
 * summary laid out by the International Patient Summary sections. Works without
 * signing in; the data comes only from the link.
 */
export default function SharedSummary() {
  const r = useTheme().roles;
  const [s, setS] = useState<Summary | null | undefined>(undefined);
  useEffect(() => {
    const data = new URLSearchParams(window.location.hash.slice(1)).get("d");
    if (!data) return setS(null);
    decodeSummary(data).then(setS);
  }, []);

  function downloadBundle() {
    if (!s) return;
    const blob = new Blob([JSON.stringify(toIpsBundle(s), null, 2)], { type: "application/fhir+json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ips-${s.p.n.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase() || "patient"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Box component="main" sx={{ maxWidth: 900, mx: "auto", px: { xs: 2, md: 3 }, pt: { xs: 3, md: 5 }, pb: 6 }}>
      <Stack direction="row" alignItems="flex-start" spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" color="text.secondary" component="p">{t("International Patient Summary")}</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 24, md: 28 }, lineHeight: { xs: "32px", md: "36px" } }}>{s ? s.p.n : t("Patient summary")}</Typography>
          {s && (
            <Typography variant="body2" color="text.secondary">
              {[s.p.b && `${t("Date of birth")}: ${formatDate(s.p.b)}`, s.p.g && SEX[s.p.g] && t(SEX[s.p.g]!)].filter(Boolean).join(" · ")}
            </Typography>
          )}
        </Box>
        <LanguageMenu trigger={(open, current) => <Button className="no-print" startIcon={<Language />} onClick={(e) => open(e.currentTarget)} aria-label={`${t("Language")}: ${current}`} sx={{ minHeight: 48 }}>{current}</Button>} />
      </Stack>

      {s === undefined && <LoadingRows />}
      {s === null && <EmptyState icon={<Warning />} title={t("This summary can’t be opened")} body={t("The link is incomplete or damaged. Ask the patient to show the code again.")} />}
      {s && (
        <Stack spacing={2}>
          <Box sx={{ bgcolor: r.secondaryContainer, color: r.onSecondaryContainer, borderRadius: 4, px: 2, py: 1.5 }}>
            <Typography variant="body2">{t("Shared by the patient from {provider} on {date}.", { provider: s.src, date: formatDate(s.at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) })}</Typography>
          </Box>

          <Section title={t("Allergies and intolerances")} icon={<Warning />} empty={!s.a.length}>
            {s.a.map(([name, crit, reaction, ver], i) => (
              <Row key={i} icon={<Warning />} iconTone={crit === "high" ? "alert" : "neutral"} title={name} subtitle={reaction}
                meta={<><StatusChip tone={crit === "high" ? "error" : "neutral"} label={t(crit === "high" ? "High risk" : crit === "low" ? "Low risk" : "Risk not recorded")} />{ver === "unconfirmed" && <StatusChip tone="neutral" label={t("Unconfirmed")} />}</>} />
            ))}
          </Section>

          <Section title={t("Problem list")} icon={<Assignment />} empty={!s.c.length}>
            {s.c.map(([name, status, onset, end], i) => {
              const active = !status || ["active", "recurrence", "relapse"].includes(status);
              const fmt = (d: string) => formatDate(d, { month: "long", year: "numeric" });
              return <Row key={i} icon={<Assignment />} title={name} subtitle={active ? (onset ? t("Since {date}", { date: fmt(onset) }) : "") : [onset, end].filter(Boolean).map(fmt).join(" – ")}
                meta={<StatusChip tone={active ? "info" : "neutral"} label={active ? t("Active") : t("Resolved")} />} />;
            })}
          </Section>

          <Section title={t("Medication summary")} icon={<Medication />} empty={!s.m.length}>
            {s.m.map(([name, dose, status], i) => (
              <Row key={i} icon={<Medication />} title={name} subtitle={dose}
                meta={<StatusChip tone={status === "active" ? "success" : "neutral"} label={MED_STATUS[status] ? t(MED_STATUS[status]!) : status} />} />
            ))}
          </Section>

          <Section title={t("Immunizations")} icon={<Vaccines />} empty={!s.i.length}>
            {s.i.map(([name, date], i) => <Row key={i} icon={<Vaccines />} title={name} subtitle={formatDate(date)} />)}
          </Section>

          <Section title={t("Results")} icon={<Science />} empty={!s.r.length}>
            {s.r.map(([name, rawValue, unit, interp, date, rawRange], i) => {
              const flag = FLAG[interp];
              const { value, range } = formatSharedResult(rawValue, rawRange);
              return <Row key={i} icon={<Science />} title={name} subtitle={[`${value} ${unit}`.trim(), formatDate(date), range && t("Typical range {range}", { range })].filter(Boolean).join(" · ")}
                trailing={flag ? <StatusChip tone={flag[1]} label={t(flag[0])} /> : undefined} />;
            })}
          </Section>

          <Note>{t("Shared by the patient with a QR code. It includes only what their provider made available to them, so it may not be complete. Nothing is stored online: the information is held in the link itself.")}</Note>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} className="no-print">
            <Button variant="contained" color="secondary" startIcon={<Download />} onClick={downloadBundle}>{t("Download IPS (FHIR JSON)")}</Button>
            <Button variant="contained" color="secondary" startIcon={<Print />} onClick={() => window.print()}>{t("Print")}</Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
