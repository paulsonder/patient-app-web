import { Button, Chip, Stack, Typography } from "@mui/material";
import { Assignment, Autorenew, Description, Image, Medication, Person, Vaccines, Warning } from "../components/icons";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import { useResources, useSource } from "../session";
import { byDateDesc, isImaging, sameDrug, toAllergy, toCondition, toDocument, toImaging, toImmunization, toMedicationStatement, toPrescription } from "../fhir/mappers";
import { bidi, Card, ListCard, LoadingRows, Note, Page, QueryState, Row, SectionTitle, StatusChip } from "../components/ui";
import { DownloadRecord } from "./MyHealth";
import { t } from "../i18n";
import { ShareVaccinationsButton } from "../components/ShareSummary";

export function Allergies() {
  const source = useSource();
  const q = useResources("AllergyIntolerance", toAllergy);
  return (
    <Page title={t("Allergies")} back>
      <Note>{t("Recorded by {provider}. If something is missing or wrong, tell your care team.", { provider: source.provider.name })}</Note>
      <QueryState q={q} what={t("Allergies")} icon={<Warning />} provider={source.provider.name}>
        {(items) => (
          <ListCard label={t("Allergies")}>
            {items.map((a) => (
              <Row key={a.id} icon={<Warning />} iconTone={a.tone === "error" ? "alert" : "neutral"} title={a.name} subtitle={a.reaction}
                meta={<><StatusChip tone={a.tone} label={a.risk} />{a.category && <StatusChip tone="neutral" label={a.category} />}{a.unconfirmed && <StatusChip tone="neutral" label={t("Unconfirmed")} />}</>} />
            ))}
          </ListCard>
        )}
      </QueryState>
    </Page>
  );
}

export function Conditions() {
  const source = useSource();
  const q = useResources("Condition", toCondition);
  return (
    <Page title={t("Conditions")} back>
      <Note>{t("Recorded by {provider}. Some sensitive records may not be shown here.", { provider: source.provider.name })}</Note>
      <QueryState q={q} what={t("Conditions")} icon={<Assignment />} provider={source.provider.name}>
        {(items) => (
          <>
            {[[t("Active"), items.filter((c) => c.active)], [t("Past"), items.filter((c) => !c.active)]].map(([label, list]) =>
              (list as typeof items).length ? (
                <Stack key={label as string} spacing={2}>
                  <SectionTitle>{label as string}</SectionTitle>
                  <ListCard label={label as string}>
                    {(list as typeof items).map((c) => <Row key={c.id} icon={<Assignment />} title={c.name} subtitle={[c.when, c.recorder].filter(Boolean).join(" · ")} meta={<StatusChip tone={c.active ? "info" : "neutral"} label={c.active ? t("Active") : t("Resolved")} />} />)}
                  </ListCard>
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
  const navigate = useNavigate();
  const q = useResources("MedicationStatement", toMedicationStatement);
  return (
    <Page title={t("Medications")} back>
      <Note>{t("This is the list your provider holds. It may not include medicines you buy yourself.")}</Note>
      <QueryState q={q} what={t("Medications")} icon={<Medication />} provider={source.provider.name}>
        {(items) => (
          <>
            {[[t("Taking now"), items.filter((m) => m.active)], [t("Stopped"), items.filter((m) => !m.active)]].map(([label, list]) =>
              (list as typeof items).length ? (
                <Stack key={label as string} spacing={2}>
                  <SectionTitle>{label as string}</SectionTitle>
                  <ListCard label={label as string}>
                  {(list as typeof items).map((m) => <Row key={m.id} icon={<Medication />} title={m.name} subtitle={m.how} meta={<StatusChip tone={m.active ? "success" : "neutral"} label={m.active ? t("Active") : m.status} />} onClick={() => navigate(`/health/medications/${encodeURIComponent(m.id)}`)} />)}
                  </ListCard>
                </Stack>
              ) : null,
            )}
          </>
        )}
      </QueryState>
    </Page>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: 120, flexShrink: 0 }}>{label}</Typography>
      <Typography variant="body2" {...bidi(value)}>{value}</Typography>
    </Stack>
  );
}

export function MedicationDetail() {
  const { id = "" } = useParams();
  const source = useSource();
  const navigate = useNavigate();
  const r = useTheme().roles;
  const meds = useResources("MedicationStatement", toMedicationStatement);
  const rx = useResources("MedicationRequest", toPrescription);
  if (meds.isPending) return <Page title={t("Medication")} back><LoadingRows /></Page>;
  const m = meds.data?.items.find((x) => x.id === decodeURIComponent(id));
  if (!m) return <Page title={t("Medication")} back><Typography color="text.secondary">{t("This medicine isn’t in your record any more.")}</Typography></Page>;
  const prescriptions = (rx.data?.items ?? []).filter((p) => sameDrug(p.name, m.name));
  const current = prescriptions.find((p) => p.active) ?? prescriptions[0];
  return (
    <Page title={m.name} back>
      <Stack direction="row" spacing={1} sx={{ mt: -1 }}>
        <StatusChip tone={m.active ? "success" : "neutral"} label={m.status} />
        {m.asNeeded && <StatusChip tone="neutral" label={t("When needed")} />}
      </Stack>
      {m.how && (
        <Card sx={{ bgcolor: r.primaryContainer, color: r.onPrimaryContainer }}>
          <Typography variant="subtitle2">{t("How to take it")}</Typography>
          <Typography variant="h3" component="p" sx={{ my: 0.5, fontWeight: 400 }} {...bidi(m.how)}>{m.how}</Typography>
          {(m.route || m.note) && <Typography variant="body2">{[m.route, m.note].filter(Boolean).join(". ")}</Typography>}
        </Card>
      )}
      <Card title={t("About this medicine")}>
        <Detail label={t("Reason")} value={m.reason} />
        <Detail label={t("Started")} value={m.started} />
        <Detail label={t("Stopped")} value={m.stopped} />
        <Detail label={t("Why stopped")} value={m.stopReason} />
        <Detail label={t("Recorded by")} value={m.recordedBy} />
        {!m.reason && !m.started && !m.recordedBy && <Typography variant="body2" color="text.secondary">{t("Your provider hasn’t shared more details.")}</Typography>}
      </Card>
      {current && (
        <Card title={t("Prescription")} action={<StatusChip tone={current.active ? "success" : "neutral"} label={current.active ? t("Active") : t("Completed")} />}>
          <Stack spacing={0.75}>
            <Typography variant="body2">{current.name}</Typography>
            {(current.repeats || current.validUntil) && (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ color: "text.secondary" }}>
                <Autorenew sx={{ fontSize: 20 }} />
                <Typography variant="body2">{[current.repeats, current.validUntil && t("valid until {date}", { date: current.validUntil })].filter(Boolean).join(" · ")}</Typography>
              </Stack>
            )}
            {(current.prescriber || current.date) && (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ color: "text.secondary" }}>
                <Person sx={{ fontSize: 20 }} />
                <Typography variant="body2">{[current.prescriber, current.date].filter(Boolean).join(" · ")}</Typography>
              </Stack>
            )}
          </Stack>
          <Button sx={{ mt: 1, ml: -1 }} onClick={() => navigate("/care/prescriptions")} aria-label={t("View all prescriptions")}>{t("View all")}</Button>
        </Card>
      )}
      <Note>{t("This is what {provider} has recorded. Don’t stop or change a medicine without talking to your care team.", { provider: source.provider.name })}</Note>
    </Page>
  );
}

export function Immunizations() {
  const source = useSource();
  const q = useResources("Immunization", toImmunization);
  return (
    <Page title={t("Immunizations")} back>
      <QueryState q={q} what={t("Immunizations")} icon={<Vaccines />} provider={source.provider.name}>
        {(items) => <ListCard label={t("Immunizations")}>{items.map((i) => <Row key={i.id} icon={<Vaccines />} title={i.name} subtitle={[i.date, i.dose].filter(Boolean).join(" · ")} meta={i.lot || i.place ? <Typography variant="caption" color="text.secondary">{[i.lot, i.place].filter(Boolean).join(" · ")}</Typography> : undefined} />)}</ListCard>}
      </QueryState>
      <DownloadRecord note={t("Download a record to share with a school, employer or travel clinic.")} first={<ShareVaccinationsButton />} />
    </Page>
  );
}

export function Imaging() {
  const source = useSource();
  const q = useResources<fhir4.DiagnosticReport, ReturnType<typeof toImaging>>("DiagnosticReport", toImaging, { filter: isImaging });
  return (
    <Page title={t("Imaging")} back>
      <QueryState q={q} what={t("Imaging reports")} icon={<Image />} provider={source.provider.name}>
        {(items) => (
          <Stack spacing={2}>
            {items.map((r) => (
              <Card key={r.id} title={r.name} action={<StatusChip tone={r.final ? "success" : "neutral"} label={r.final ? t("Final report") : t("Preliminary")} />}>
                <Typography variant="body2" color="text.secondary" gutterBottom>{[r.date, r.reporter].filter(Boolean).join(" · ")}</Typography>
                {r.conclusion && <><Typography variant="h5" component="h3" sx={{ mt: 1 }}>{t("Conclusion")}</Typography><Typography variant="body2">{r.conclusion}</Typography></>}
              </Card>
            ))}
            <Note>{t("Images aren’t shown in the app. Your care team will explain what a report means for you.")}</Note>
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
    <Page title={t("Documents")} back>
      <QueryState q={q} what={t("Documents")} icon={<Description />} provider={source.provider.name}>
        {(items) => {
          const kinds = ["All", ...new Set(items.map((d) => (/letter/i.test(d.title) ? "Letters" : /report/i.test(d.title) ? "Reports" : /discharge/i.test(d.title) ? "Discharge" : "Other")))];
          const shown = items.filter((d) => filter === "All" || (filter === "Letters" ? /letter/i.test(d.title) : filter === "Reports" ? /report/i.test(d.title) : filter === "Discharge" ? /discharge/i.test(d.title) : true)).sort(byDateDesc);
          return (
            <>
              <Stack direction="row" spacing={1} sx={{ overflowX: "auto" }}>
                {kinds.map((k) => <Chip key={k} label={t(k)} variant={k === filter ? "filled" : "outlined"} color={k === filter ? "secondary" : "default"} onClick={() => setFilter(k)} />)}
              </Stack>
              <ListCard label={t("Documents")}>
                {shown.map((d) => <Row key={d.id} icon={<Description />} title={d.title} subtitle={[d.date, d.contentType, d.author].filter(Boolean).join(" · ")} onClick={d.url ? () => window.open(d.url, "_blank", "noopener") : undefined} chevron={!!d.url} />)}
              </ListCard>
            </>
          );
        }}
      </QueryState>
    </Page>
  );
}
