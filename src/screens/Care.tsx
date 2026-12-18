import { Box, Button, Grid2 as Grid, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { Autorenew, CalendarMonth, CreditCard, Info, Medication, Person, Place } from "../components/icons";
import { useTheme } from "@mui/material/styles";
import { Referral as Send } from "../components/icons";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useResources, useSource, useSupports } from "../session";
import { toAppointment, toPrescription, toReferral, type AppointmentVM, type ReferralVM } from "../fhir/mappers";
import { bidi, Card, ListCard, Note, NotAvailable, Page, QueryState, Row, SectionTitle, StatusChip } from "../components/ui";
import { t } from "../i18n";
import { ShareSummaryButton } from "../components/ShareSummary";

function Line({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ color: "text.secondary", "& svg": { fontSize: 20 } }}>
      {icon}
      <Typography variant="body2" {...bidi(children)}>{children}</Typography>
    </Stack>
  );
}

function icsFor(title: string, start: string) {
  const dt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const s = new Date(start);
  const e = new Date(s.getTime() + 30 * 60000);
  // Escape text as iCalendar requires, so a title can't add lines of its own.
  const text = title.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n|\r/g, "\\n");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//patient-app//EN", "BEGIN:VEVENT", `UID:${dt(s)}-${crypto.randomUUID()}`, `DTSTAMP:${dt(new Date())}`,
    `DTSTART:${dt(s)}`, `DTEND:${dt(e)}`, `SUMMARY:${text}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

const useAppointments = () => useResources<fhir4.Appointment, AppointmentVM>("Appointment", toAppointment);
const usePrescriptions = () => useResources("MedicationRequest", toPrescription);
const useReferrals = () => useResources<fhir4.ServiceRequest, ReferralVM>("ServiceRequest", toReferral);
const upcomingFirst = (items: AppointmentVM[]) => items.filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start));

/** "Next appointment" card (Figma: Next appointment). */
function NextAppointment({ next, loading }: { next?: AppointmentVM; loading: boolean }) {
  const r = useTheme().roles;
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  if (loading) return <Skeleton variant="rounded" height={200} sx={{ borderRadius: 4 }} />;
  if (!next) return <Card title={t("Next appointment")}><Typography color="text.secondary">{t("No upcoming appointments.")}</Typography></Card>;
  const who = [next.who, next.title].filter(Boolean).join(" · ");
  return (
    <Card tone="accent" sx={{ p: 2.5 }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="h4" component="h2" sx={{ flex: 1 }}>{t("Next appointment")}</Typography>
        <StatusChip tone="emphasis" label={next.relative} />
      </Stack>
      <Typography variant={wide ? "h2" : "h3"} component="p" sx={{ mb: 1.5, fontWeight: 400 }}>{next.when}</Typography>
      <Stack direction={wide ? "row" : "column"} useFlexGap flexWrap="wrap" columnGap={4} rowGap={0.75} sx={{ "& > *": { flexShrink: 0 } }}>
        {who && <Line icon={<Person />}>{who}</Line>}
        {next.where && <Line icon={<Place />}>{next.where}</Line>}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
        {next.where && <Button startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(next.where)}`} target="_blank" rel="noopener" sx={{ color: r.onSecondaryContainer, minHeight: 48, px: 2 }}>{t("Directions")}</Button>}
        <Button startIcon={<CalendarMonth />} href={icsFor(next.title, next.start)} download="appointment.ics" sx={{ color: r.onSecondaryContainer, minHeight: 48, px: 2 }}>{t("Add to calendar")}</Button>
      </Stack>
    </Card>
  );
}

// ---------- subpages ----------
function Appointments() {
  const source = useSource();
  const q = useAppointments();
  return (
    <Page title={t("Appointments")} back>
      <QueryState q={q} what={t("Appointments")} icon={<CalendarMonth />} provider={source.provider.name}>
        {(items) => {
          const upcoming = upcomingFirst(items);
          const past = items.filter((a) => !a.upcoming).sort((a, b) => b.start.localeCompare(a.start));
          return (
            <>
              <SectionTitle>{t("Upcoming")}</SectionTitle>
              {upcoming.length ? upcoming.map((a) => (
                <Card key={a.id} title={a.when} action={<StatusChip tone="info" label={a.relative} />}>
                  <Stack spacing={0.75}>
                    <Typography variant="body2">{a.title}</Typography>
                    {a.who && <Line icon={<Person />}>{a.who}</Line>}
                    {a.where && <Line icon={<Place />}>{a.where}</Line>}
                    {a.instruction && <Line icon={<Info />}>{a.instruction}</Line>}
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                    {a.where && <Button startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(a.where)}`} target="_blank" rel="noopener">{t("Directions")}</Button>}
                    <Button startIcon={<CalendarMonth />} href={icsFor(a.title, a.start)} download="appointment.ics">{t("Add to calendar")}</Button>
                  </Stack>
                </Card>
              )) : <Typography color="text.secondary">{t("No upcoming appointments.")}</Typography>}
              {past.length > 0 && (
                <>
                  <SectionTitle>{t("Past")}</SectionTitle>
                  <ListCard label={t("Past appointments")}>
                    {past.map((a) => <Row key={a.id} icon={<CalendarMonth />} title={a.when} subtitle={a.who || a.title} trailing={<StatusChip tone="neutral" label={a.status} />} />)}
                  </ListCard>
                </>
              )}
            </>
          );
        }}
      </QueryState>
    </Page>
  );
}

function Prescriptions() {
  const source = useSource();
  const q = usePrescriptions();
  return (
    <Page title={t("Prescriptions")} back>
      <QueryState q={q} what={t("Prescriptions")} icon={<Medication />} provider={source.provider.name}>
        {(items) => (
          <>
            {items.some((p) => p.active) && <SectionTitle>{t("Active")}</SectionTitle>}
            {items.filter((p) => p.active).map((p) => (
              <Card key={p.id} title={p.name} action={<StatusChip tone="success" label={t("Active")} />}>
                <Stack spacing={0.75}>
                  {p.how && <Line icon={<Medication />}>{p.how}</Line>}
                  {(p.repeats || p.validUntil) && <Line icon={<Autorenew />}>{[p.repeats, p.validUntil && t("valid until {date}", { date: p.validUntil })].filter(Boolean).join(" · ")}</Line>}
                  {(p.prescriber || p.date) && <Line icon={<Person />}>{[p.prescriber, p.date].filter(Boolean).join(" · ")}</Line>}
                </Stack>
              </Card>
            ))}
            {items.some((p) => !p.active) && (
              <>
                <SectionTitle>{t("Past")}</SectionTitle>
                <ListCard label={t("Past prescriptions")}>
                  {items.filter((p) => !p.active).map((p) => <Row key={p.id} icon={<Medication />} title={p.name} subtitle={p.date} trailing={<StatusChip tone="neutral" label={t("Completed")} />} />)}
                </ListCard>
              </>
            )}
            <Note>{t("To request a repeat, contact your clinic or pharmacy.")}</Note>
          </>
        )}
      </QueryState>
    </Page>
  );
}

function Referrals() {
  const source = useSource();
  const q = useReferrals();
  return (
    <Page title={t("Referrals")} back>
      <QueryState q={q} what={t("Referrals")} icon={<Send />} provider={source.provider.name}>
        {(items) => (
          <>
            {items.some((r) => r.open) && <SectionTitle>{t("Open")}</SectionTitle>}
            {items.filter((r) => r.open).map((r) => (
              <Card key={r.id} title={r.name} action={<StatusChip tone="info" label={r.status} />}>
                <Stack spacing={0.75}>
                  {r.to && <Line icon={<Send />}>{t("To {name}", { name: r.to })}</Line>}
                  {(r.from || r.date) && <Line icon={<Person />}>{[t("From {name}", { name: r.from || t("your clinic") }), r.date].filter(Boolean).join(" · ")}</Line>}
                </Stack>
              </Card>
            ))}
            {items.some((r) => !r.open) && (
              <>
                <SectionTitle>{t("Closed")}</SectionTitle>
                <ListCard label={t("Closed referrals")}>
                  {items.filter((r) => !r.open).map((r) => <Row key={r.id} icon={<Send />} title={r.name} subtitle={[r.to, r.date].filter(Boolean).join(" · ")} trailing={<StatusChip tone="neutral" label={r.status} />} />)}
                </ListCard>
              </>
            )}
            <Note>{t("Referrals are shown for information. Questions go to the clinic that made the referral.")}</Note>
          </>
        )}
      </QueryState>
    </Page>
  );
}

function Payments() {
  const source = useSource();
  const s = useSupports("Invoice");
  return (
    <Page title={t("Payments")} back>
      {s.data ? <Note>{t("Billing support is planned for a later version.")}</Note> : <NotAvailable what={t("Payments")} provider={source.provider.name} icon={<CreditCard />} />}
    </Page>
  );
}

// ---------- overview (same pattern as History) ----------
function CareOverview() {
  const navigate = useNavigate();
  const appts = useAppointments();
  const rx = usePrescriptions();
  const refs = useReferrals();
  const billing = useSupports("Invoice");

  const upcoming = upcomingFirst(appts.data?.items ?? []);
  const activeRx = (rx.data?.items ?? []).filter((p) => p.active);
  const summary = <T,>(q: { data?: { supported: boolean; items: T[] } }, text: (items: T[]) => string) =>
    !q.data ? t("Loading…") : !q.data.supported ? t("Not shared by your provider") : text(q.data.items);

  const sections = [
    { title: t("Appointments"), icon: <CalendarMonth />, to: "appointments", sub: summary(appts, (i) => t("{n} upcoming · {m} past", { n: i.filter((a) => a.upcoming).length, m: i.filter((a) => !a.upcoming).length })) },
    { title: t("Prescriptions"), icon: <Medication />, to: "prescriptions", sub: summary(rx, (i) => t("{n} active · {m} past", { n: i.filter((p) => p.active).length, m: i.filter((p) => !p.active).length })) },
    { title: t("Referrals"), icon: <Send />, to: "referrals", sub: summary(refs, (i) => t("{n} open · {m} closed", { n: i.filter((r) => r.open).length, m: i.filter((r) => !r.open).length })) },
    { title: t("Payments"), icon: <CreditCard />, to: "payments", sub: billing.data === undefined ? t("Loading…") : billing.data ? t("Invoices and payments") : t("Not shared by your provider") },
  ];

  return (
    <Page title={t("My care")}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2} alignItems={{ xs: "stretch", md: "flex-start" }}>
            <Box sx={{ alignSelf: "stretch" }}><NextAppointment next={upcoming[0]} loading={appts.isPending} /></Box>
            <ShareSummaryButton variant="outlined" />
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card title={t("Active prescriptions")} flush action={<Button onClick={() => navigate("/care/prescriptions")} aria-label={t("View all prescriptions")}>{t("View all")}</Button>}>
            {activeRx.length ? activeRx.map((p) => (
              <Row key={p.id} icon={<Medication />} title={p.name} subtitle={[p.repeats, p.validUntil && t("valid until {date}", { date: p.validUntil })].filter(Boolean).join(" · ") || p.how} onClick={() => navigate("/care/prescriptions")} />
            )) : <Typography color="text.secondary" sx={{ px: 2, py: 1.5 }}>{rx.isPending ? t("Loading…") : t("No active prescriptions.")}</Typography>}
          </Card>
        </Grid>
      </Grid>
      <SectionTitle>{t("Access health services")}</SectionTitle>
      <ListCard label={t("Access health services")}>
        {sections.map((s) => <Row key={s.to} icon={s.icon} iconTone="accent" title={s.title} subtitle={s.sub} onClick={() => navigate(`/care/${s.to}`)} />)}
      </ListCard>
    </Page>
  );
}

export default function Care() {
  const { tab } = useParams();
  switch (tab) {
    case undefined:
      return <CareOverview />;
    case "appointments":
      return <Appointments />;
    case "prescriptions":
      return <Prescriptions />;
    case "referrals":
      return <Referrals />;
    case "payments":
      return <Payments />;
    default:
      return <Navigate to="/care" replace />;
  }
}
