import { useEffect, useState } from "react";
import { Box, Button, List, Stack, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Download, Language, Print, Vaccines, Warning } from "../components/icons";
import { bidi, Card, EmptyState, LoadingRows, Note, Row } from "../components/ui";
import LanguageMenu from "../components/LanguageMenu";
import { decodeVaxRecord, toVaxBundle, type VaxRecord } from "../ips/vaccinations";
import { formatDate } from "../fhir/mappers";
import { t } from "../i18n";

/** "2/3" → "Dose 2 of 3", "2" → "Dose 2", anything else as recorded. */
function doseLabel(dose: string) {
  const m = /^(\d+)(?:\/(\d+))?$/.exec(dose);
  if (!m) return dose;
  return m[2] ? t("Dose {n} of {m}", { n: m[1]!, m: m[2] }) : t("Dose {n}", { n: m[1]! });
}

/**
 * What a clinic or health worker sees after scanning a patient's vaccination QR code. Works without
 * signing in; the data comes only from the link. It is an unsigned copy, and says so first.
 */
export default function SharedVaccinations() {
  const r = useTheme().roles;
  const [rec, setRec] = useState<VaxRecord | null | undefined>(undefined);
  useEffect(() => {
    const data = new URLSearchParams(window.location.hash.slice(1)).get("d");
    if (!data) return setRec(null);
    decodeVaxRecord(data).then(setRec);
  }, []);

  function downloadBundle() {
    if (!rec) return;
    const blob = new Blob([JSON.stringify(toVaxBundle(rec), null, 2)], { type: "application/fhir+json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `vaccinations-${rec.p.n.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase() || "patient"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Box component="main" sx={{ maxWidth: 900, mx: "auto", px: { xs: 2, md: 3 }, pt: { xs: 3, md: 5 }, pb: 6 }}>
      <Stack direction="row" alignItems="flex-start" spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" color="text.secondary" component="p">{t("Vaccination history")}</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 24, md: 28 }, lineHeight: { xs: "32px", md: "36px" } }}>{rec ? rec.p.n : t("Vaccination history")}</Typography>
          {rec?.p.b && <Typography variant="body2" color="text.secondary">{`${t("Date of birth")}: ${formatDate(rec.p.b)}`}</Typography>}
        </Box>
        <LanguageMenu trigger={(open, current) => <Button className="no-print" startIcon={<Language />} onClick={(e) => open(e.currentTarget)} aria-label={`${t("Language")}: ${current}`} sx={{ minHeight: 48 }}>{current}</Button>} />
      </Stack>

      {rec === undefined && <LoadingRows />}
      {rec === null && <EmptyState icon={<Warning />} title={t("This summary can’t be opened")} body={t("The link is incomplete or damaged. Ask the patient to show the code again.")} />}
      {rec && (
        <Stack spacing={2}>
          {/* First and unmissable, on screen and in print: this is not a certificate. */}
          <Box role="note" sx={{ bgcolor: r.errorContainer, color: r.onErrorContainer, borderRadius: 4, px: 2, py: 1.5, display: "flex", gap: 1.5 }}>
            <Warning sx={{ mt: "2px" }} />
            <Box>
              <Typography variant="h5" component="p">{t("Not an official vaccination certificate")}</Typography>
              <Typography variant="body2">{t("This copy was shared by the patient from their health record. It can’t be verified and is not proof of vaccination for travel.")}</Typography>
            </Box>
          </Box>
          <Box sx={{ bgcolor: r.secondaryContainer, color: r.onSecondaryContainer, borderRadius: 4, px: 2, py: 1.5 }}>
            <Typography variant="body2">{t("Shared by the patient from {provider} on {date}.", { provider: rec.src, date: formatDate(rec.at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) })}</Typography>
          </Box>

          <Card title={t("Immunizations")} flush>
            <List disablePadding>
              {rec.i.map(([name, date, dose, lot, place, maker], i) => (
                <Row key={i} icon={<Vaccines />} title={name} subtitle={[date && formatDate(date), dose && doseLabel(dose)].filter(Boolean).join(" · ")}
                  meta={lot || place || maker ? <Typography variant="caption" color="text.secondary" {...bidi([lot && t("Lot {lot}", { lot }), maker, place].filter(Boolean).join(" · "))}>{[lot && t("Lot {lot}", { lot }), maker, place].filter(Boolean).join(" · ")}</Typography> : undefined} />
              ))}
            </List>
          </Card>

          <Note>{t("Shared by the patient with a QR code. It includes only what their provider made available to them, so it may not be complete. Nothing is stored online: the information is held in the link itself.")}</Note>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} className="no-print">
            <Button variant="contained" color="secondary" startIcon={<Download />} onClick={downloadBundle}>{t("Download (FHIR JSON)")}</Button>
            <Button variant="contained" color="secondary" startIcon={<Print />} onClick={() => window.print()}>{t("Print")}</Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
