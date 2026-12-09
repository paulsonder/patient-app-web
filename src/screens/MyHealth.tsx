import { Box, Button, Grid2 as Grid, List, Stack, Typography } from "@mui/material";
import Warning from "@mui/icons-material/Warning";
import Assignment from "@mui/icons-material/Assignment";
import Medication from "@mui/icons-material/Medication";
import Vaccines from "@mui/icons-material/Vaccines";
import Science from "@mui/icons-material/Science";
import Image from "@mui/icons-material/Image";
import Description from "@mui/icons-material/Description";
import Download from "@mui/icons-material/Download";
import { useNavigate } from "react-router-dom";
import { useResources, useSource, usePatient } from "../session";
import { byDateDesc, isImaging, isLab, patientName, toAllergy, toCondition, toDocument, toImaging, toImmunization, toMedicationStatement, toResult } from "../fhir/mappers";
import type { ReactNode } from "react";
import { Card, Note, Page, Row, SectionTitle, StatusChip } from "../components/ui";

/** "Take your record with you" — sits at the bottom of a page. */
export function DownloadRecord({ note }: { note?: ReactNode }) {
  return (
    <Stack spacing={2} className="no-print" sx={{ pt: 1 }}>
      <SectionTitle>Take your record with you</SectionTitle>
      {note && <Note>{note}</Note>}
      <Box>
        <Button variant="contained" color="secondary" startIcon={<Download />} onClick={exportSummary}>Download summary (PDF)</Button>
      </Box>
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
  const n = (q: { data?: { supported: boolean; items: unknown[] } }, label: string) => {
    if (!q.data) return "Loading…";
    if (!q.data.supported) return "Not shared by your provider";
    const c = q.data.items.length;
    return `${c} ${c === 1 && label.endsWith("s") ? label.slice(0, -1) : label}`;
  };

  const records = [
    { title: "Allergies", sub: n(allergies, "recorded"), icon: <Warning />, to: "allergies" },
    { title: "Conditions", sub: n(conditions, "recorded"), icon: <Assignment />, to: "conditions" },
    { title: "Medications", sub: n(meds, "recorded"), icon: <Medication />, to: "medications" },
    { title: "Immunizations", sub: n(imms, "recorded"), icon: <Vaccines />, to: "immunizations" },
    { title: "Lab results", sub: n(results, "results"), icon: <Science />, to: "results" },
    { title: "Imaging", sub: n(imaging, "reports"), icon: <Image />, to: "imaging" },
    { title: "Documents", sub: n(docs, "documents"), icon: <Description />, to: "documents" },
  ];

  return (
    <Page
      title="Medical history" subtitle={`${patientName(patient.data)} · from ${source.provider.name}`}
    >
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title="Important to know">
            {highRisk.map((a) => <Row key={a.id} icon={<Warning />} iconTone="alert" title={`${a.name} allergy`} subtitle={a.reaction} trailing={<StatusChip tone="error" label="High risk" />} onClick={() => navigate("/health/allergies")} />)}
            {activeConditions.map((c) => <Row key={c.id} icon={<Assignment />} title={c.name} subtitle={c.when} trailing={<StatusChip tone="info" label="Active" />} onClick={() => navigate("/health/conditions")} />)}
            {!highRisk.length && !activeConditions.length && <Typography color="text.secondary" sx={{ px: 1 }}>Nothing flagged by your provider.</Typography>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title="Taking now" action={<Button onClick={() => navigate("/health/medications")}>All medications</Button>}>
            {taking.length ? taking.map((m) => <Row key={m.id} icon={<Medication />} title={m.name} subtitle={m.how} onClick={() => navigate(`/health/medications/${encodeURIComponent(m.id)}`)} />) : <Typography color="text.secondary" sx={{ px: 1 }}>No current medicines recorded.</Typography>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card title="Latest">
            {latestResult && <Row icon={<Science />} title={`${latestResult.name} ${latestResult.display}`} subtitle={`Lab result · ${latestResult.date}`} trailing={latestResult.flag ? <StatusChip tone={latestResult.tone} label={latestResult.flag} /> : undefined} onClick={() => navigate(`/health/results/${encodeURIComponent(latestResult.code)}`)} />}
            {latestDoc && <Row icon={<Description />} title={latestDoc.title} subtitle={`Document · ${latestDoc.date}`} onClick={() => navigate("/health/documents")} />}
            {!latestResult && !latestDoc && <Typography color="text.secondary" sx={{ px: 1 }}>Nothing new.</Typography>}
          </Card>
        </Grid>
      </Grid>
      <SectionTitle>All records</SectionTitle>
      <Card>
        <List disablePadding>
          {records.map((rec) => <Row key={rec.to} icon={rec.icon} iconTone="accent" title={rec.title} subtitle={rec.sub} onClick={() => navigate(`/health/${rec.to}`)} />)}
        </List>
      </Card>
      <DownloadRecord />
    </Page>
  );
}
