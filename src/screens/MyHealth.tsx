import { Button, Grid2 as Grid, List, Stack, Typography } from "@mui/material";
import { Assignment, Description, Download, Image, Medication, Science, Vaccines, Warning } from "../components/icons";
import { useNavigate } from "react-router-dom";
import { useResources, useSource, usePatient } from "../session";
import { byDateDesc, isImaging, isLab, patientName, toAllergy, toCondition, toDocument, toImaging, toImmunization, toMedicationStatement, toResult } from "../fhir/mappers";
import type { ReactNode } from "react";
import { Card, Note, Page, Row, SectionTitle, StatusChip } from "../components/ui";
import { t, tn } from "../i18n";
import { recordButtonSx, ShareSummaryButton } from "../components/ShareSummary";

/** "Share or download your summary" — sits at the bottom of a page. */
export function DownloadRecord({ note }: { note?: ReactNode }) {
  return (
    <Stack spacing={2} className="no-print" sx={{ pt: 1 }}>
      <SectionTitle>{t("Share or download your summary")}</SectionTitle>
      {note && <Note>{note}</Note>}
      <Stack spacing={1.5} alignItems={{ xs: "stretch", md: "flex-start" }}>
        <ShareSummaryButton />
        <Button variant="contained" color="secondary" startIcon={<Download />} onClick={exportSummary} sx={recordButtonSx}>{t("Download summary (PDF)")}</Button>
      </Stack>
    </Stack>
  );
}

export function exportSummary() {
  window.print();
}

export default function MyHealth() {
  const navigate = useNavigate();
  const source = useSource();
  const patient = usePatient();
  const allergies = useResources("AllergyIntolerance", toAllergy);
  const conditions = useResources("Condition", toCondition);
  const meds = useResources("MedicationStatement", toMedicationStatement);
  const imms = useResources("Immunization", toImmunization);
  const results = useResources<fhir4.Observation, ReturnType<typeof toResult>>("Observation", toResult, { query: "category=laboratory&_sort=-date&_count=50", filter: isLab });
  const imaging = useResources<fhir4.DiagnosticReport, ReturnType<typeof toImaging>>("DiagnosticReport", toImaging, { filter: isImaging });
  const docs = useResources("DocumentReference", toDocument);

  const highRisk = allergies.data?.items.filter((a) => a.tone === "error") ?? [];
  const activeConditions = conditions.data?.items.filter((c) => c.active) ?? [];
  const taking = meds.data?.items.filter((m) => m.active) ?? [];
  const latestResult = (results.data?.items ?? []).slice().sort(byDateDesc)[0];
  const latestDoc = (docs.data?.items ?? []).slice().sort(byDateDesc)[0];
  // `label`: the singular and plural keys for the count, e.g. ["{n} result", "{n} results"].
  const n = (q: { data?: { supported: boolean; items: unknown[] } }, [one, many]: [string, string]) => {
    if (!q.data) return t("Loading…");
    if (!q.data.supported) return t("Not shared by your provider");
    return tn(q.data.items.length, one, many);
  };
  const recorded: [string, string] = ["{n} recorded", "{n} recorded"];

  const records = [
    { title: t("Allergies"), sub: n(allergies, recorded), icon: <Warning />, to: "allergies" },
    { title: t("Conditions"), sub: n(conditions, recorded), icon: <Assignment />, to: "conditions" },
    { title: t("Medications"), sub: n(meds, recorded), icon: <Medication />, to: "medications" },
    { title: t("Immunizations"), sub: n(imms, recorded), icon: <Vaccines />, to: "immunizations" },
    { title: t("Lab results"), sub: n(results, ["{n} result", "{n} results"]), icon: <Science />, to: "results" },
    { title: t("Imaging"), sub: n(imaging, ["{n} report", "{n} reports"]), icon: <Image />, to: "imaging" },
    { title: t("Documents"), sub: n(docs, ["{n} document", "{n} documents"]), icon: <Description />, to: "documents" },
  ];

  return (
    <Page
      title={t("Medical history")} subtitle={t("{name} · from {provider}", { name: patientName(patient.data), provider: source.provider.name })}
    >
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title={t("Important to know")} flush>
            {highRisk.map((a) => <Row key={a.id} icon={<Warning />} iconTone="alert" title={t("{name} allergy", { name: a.name })} subtitle={a.reaction} trailing={<StatusChip tone="error" label={t("High risk")} />} onClick={() => navigate("/health/allergies")} />)}
            {activeConditions.map((c) => <Row key={c.id} icon={<Assignment />} title={c.name} subtitle={c.when} trailing={<StatusChip tone="info" label={t("Active")} />} onClick={() => navigate("/health/conditions")} />)}
            {!highRisk.length && !activeConditions.length && <Typography color="text.secondary" sx={{ px: 2, py: 1.5 }}>{t("Nothing flagged by your provider.")}</Typography>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title={t("Taking now")} flush action={<Button onClick={() => navigate("/health/medications")} aria-label={t("View all medications")}>{t("View all")}</Button>}>
            {taking.length ? taking.map((m) => <Row key={m.id} icon={<Medication />} title={m.name} subtitle={m.how} onClick={() => navigate(`/health/medications/${encodeURIComponent(m.id)}`)} />) : <Typography color="text.secondary" sx={{ px: 2, py: 1.5 }}>{t("No current medicines recorded.")}</Typography>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title={t("Latest")} flush>
            {latestResult && <Row icon={<Science />} title={`${latestResult.name} ${latestResult.display}`} subtitle={t("Lab result · {date}", { date: latestResult.date })} trailing={latestResult.flag ? <StatusChip tone={latestResult.tone} label={latestResult.flag} /> : undefined} onClick={() => navigate(`/health/results/${encodeURIComponent(latestResult.code)}`)} />}
            {latestDoc && <Row icon={<Description />} title={latestDoc.title} subtitle={t("Document · {date}", { date: latestDoc.date })} onClick={() => navigate("/health/documents")} />}
            {!latestResult && !latestDoc && <Typography color="text.secondary" sx={{ px: 2, py: 1.5 }}>{t("Nothing new.")}</Typography>}
          </Card>
        </Grid>
      </Grid>
      <SectionTitle>{t("All records")}</SectionTitle>
      <Card flush>
        <List disablePadding>
          {records.map((rec) => <Row key={rec.to} icon={rec.icon} iconTone="accent" title={rec.title} subtitle={rec.sub} onClick={() => navigate(`/health/${rec.to}`)} />)}
        </List>
      </Card>
      <DownloadRecord />
    </Page>
  );
}
