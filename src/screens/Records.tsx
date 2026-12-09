import { Button, Chip, List, Stack, Typography } from "@mui/material";
import Warning from "@mui/icons-material/Warning";
import Assignment from "@mui/icons-material/Assignment";
import Medication from "@mui/icons-material/Medication";
import Vaccines from "@mui/icons-material/Vaccines";
import Image from "@mui/icons-material/Image";
import Description from "@mui/icons-material/Description";
import Download from "@mui/icons-material/Download";
import { useState } from "react";
import { useResources, useSource } from "../session";
import { byDateDesc, isImaging, toAllergy, toCondition, toDocument, toImaging, toImmunization, toMedicationStatement } from "../fhir/mappers";
import { Card, Note, Page, QueryState, Row, SectionLabel, StatusChip } from "../components/ui";
import { exportSummary } from "./MyHealth";

export function Allergies() {
  const source = useSource();
  const q = useResources("AllergyIntolerance", toAllergy);
  return (
    <Page title="Allergies" back>
      <Note>Recorded by {source.provider.name}. If something is missing or wrong, tell your care team.</Note>
      <QueryState q={q} what="Allergies" icon={<Warning />} provider={source.provider.name}>
        {(items) => (
          <List disablePadding>
            {items.map((a) => (
              <Row key={a.id} icon={<Warning />} iconTone={a.tone === "error" ? "alert" : "neutral"} title={a.name} subtitle={a.reaction}
                meta={<><StatusChip tone={a.tone} label={a.risk} />{a.category && <StatusChip tone="neutral" label={a.category} />}{a.unconfirmed && <StatusChip tone="neutral" label="Unconfirmed" />}</>} />
            ))}
          </List>
        )}
      </QueryState>
    </Page>
  );
}

export function Conditions() {
  const source = useSource();
  const q = useResources("Condition", toCondition);
  return (
    <Page title="Conditions" back>
      <Note>Recorded by {source.provider.name}. Some sensitive records may not be shown here.</Note>
      <QueryState q={q} what="Conditions" icon={<Assignment />} provider={source.provider.name}>
        {(items) => (
          <>
            {[["Active", items.filter((c) => c.active)], ["Past", items.filter((c) => !c.active)]].map(([label, list]) =>
              (list as typeof items).length ? (
                <Stack key={label as string}>
                  <SectionLabel>{label as string}</SectionLabel>
                  {(list as typeof items).map((c) => <Row key={c.id} icon={<Assignment />} title={c.name} subtitle={[c.when, c.recorder].filter(Boolean).join(" · ")} meta={<StatusChip tone={c.active ? "info" : "neutral"} label={c.active ? "Active" : "Resolved"} />} />)}
                </Stack>
              ) : null,
            )}
          </>
        )}
      </QueryState>
    </Page>
  );
}

export function Medications() {
  const source = useSource();
  const q = useResources("MedicationStatement", toMedicationStatement);
  return (
    <Page title="Medications" back>
      <Note>This is the list your provider holds. It may not include medicines you buy yourself.</Note>
      <QueryState q={q} what="Medications" icon={<Medication />} provider={source.provider.name}>
        {(items) => (
          <>
            {[["Taking now", items.filter((m) => m.active)], ["Stopped", items.filter((m) => !m.active)]].map(([label, list]) =>
              (list as typeof items).length ? (
                <Stack key={label as string}>
                  <SectionLabel>{label as string}</SectionLabel>
                  {(list as typeof items).map((m) => <Row key={m.id} icon={<Medication />} title={m.name} subtitle={m.how} meta={<StatusChip tone={m.active ? "success" : "neutral"} label={m.active ? "Active" : "Stopped"} />} />)}
                </Stack>
              ) : null,
            )}
          </>
        )}
      </QueryState>
    </Page>
  );
}

export function Immunizations() {
  const source = useSource();
  const q = useResources("Immunization", toImmunization);
  return (
    <Page title="Immunizations" back actions={<Button startIcon={<Download />} onClick={exportSummary}>Download</Button>}>
      <Note>Download a record to share with a school, employer or travel clinic.</Note>
      <QueryState q={q} what="Immunizations" icon={<Vaccines />} provider={source.provider.name}>
        {(items) => <List disablePadding>{items.map((i) => <Row key={i.id} icon={<Vaccines />} title={i.name} subtitle={[i.date, i.dose].filter(Boolean).join(" · ")} meta={i.lot || i.place ? <Typography variant="caption" color="text.secondary">{[i.lot, i.place].filter(Boolean).join(" · ")}</Typography> : undefined} />)}</List>}
      </QueryState>
    </Page>
  );
}

export function Imaging() {
  const source = useSource();
  const q = useResources<fhir4.DiagnosticReport, ReturnType<typeof toImaging>>("DiagnosticReport", toImaging, { filter: isImaging });
  return (
    <Page title="Imaging" back>
      <QueryState q={q} what="Imaging reports" icon={<Image />} provider={source.provider.name}>
        {(items) => (
          <Stack spacing={2}>
            {items.map((r) => (
              <Card key={r.id} title={r.name} action={<StatusChip tone={r.final ? "success" : "neutral"} label={r.final ? "Final report" : "Preliminary"} />}>
                <Typography variant="body2" color="text.secondary" gutterBottom>{[r.date, r.reporter].filter(Boolean).join(" · ")}</Typography>
                {r.conclusion && <><Typography variant="h5" component="h3" sx={{ mt: 1 }}>Conclusion</Typography><Typography variant="body2">{r.conclusion}</Typography></>}
              </Card>
            ))}
            <Note>Images aren’t shown in the app. Your care team will explain what a report means for you.</Note>
          </Stack>
        )}
      </QueryState>
    </Page>
  );
}

export function Documents() {
  const source = useSource();
  const q = useResources("DocumentReference", toDocument);
  const [filter, setFilter] = useState("All");
  return (
    <Page title="Documents" back>
      <QueryState q={q} what="Documents" icon={<Description />} provider={source.provider.name}>
        {(items) => {
          const kinds = ["All", ...new Set(items.map((d) => (/letter/i.test(d.title) ? "Letters" : /report/i.test(d.title) ? "Reports" : /discharge/i.test(d.title) ? "Discharge" : "Other")))];
          const shown = items.filter((d) => filter === "All" || (filter === "Letters" ? /letter/i.test(d.title) : filter === "Reports" ? /report/i.test(d.title) : filter === "Discharge" ? /discharge/i.test(d.title) : true)).sort(byDateDesc);
          return (
            <>
              <Stack direction="row" spacing={1} sx={{ overflowX: "auto" }}>
                {kinds.map((k) => <Chip key={k} label={k} variant={k === filter ? "filled" : "outlined"} color={k === filter ? "secondary" : "default"} onClick={() => setFilter(k)} />)}
              </Stack>
              <List disablePadding>
                {shown.map((d) => <Row key={d.id} icon={<Description />} title={d.title} subtitle={[d.date, d.contentType, d.author].filter(Boolean).join(" · ")} onClick={d.url ? () => window.open(d.url, "_blank", "noopener") : undefined} chevron={!!d.url} />)}
              </List>
            </>
          );
        }}
      </QueryState>
    </Page>
  );
}
