import { Button, Grid2 as Grid, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Medication from "@mui/icons-material/Medication";
import { ReferralIcon as Send } from "../components/navIcons";
import CreditCard from "@mui/icons-material/CreditCard";
import Person from "@mui/icons-material/Person";
import Place from "@mui/icons-material/Place";
import Info from "@mui/icons-material/Info";
import Autorenew from "@mui/icons-material/Autorenew";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { usePatient, useResources, useSource, useSupports } from "../session";
import { patientName, toAppointment, toPrescription, toReferral, type AppointmentVM, type ReferralVM } from "../fhir/mappers";
import { Card, ListCard, Note, NotAvailable, Page, QueryState, Row, SectionTitle, StatusChip } from "../components/ui";

function Line({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ color: "text.secondary", "& svg": { fontSize: 20 } }}>
      {icon}
      <Typography variant="body2">{children}</Typography>
    </Stack>
  );
}

function icsFor(title: string, start: string) {
  const dt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const s = new Date(start);
  const e = new Date(s.getTime() + 30 * 60000);
  const body = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nDTSTART:${dt(s)}\nDTEND:${dt(e)}\nSUMMARY:${title}\nEND:VEVENT\nEND:VCALENDAR`;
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
  if (!next) return <Card title="Next appointment"><Typography color="text.secondary">No upcoming appointments.</Typography></Card>;
  const who = [next.who, next.title].filter(Boolean).join(" · ");
  return (
    <Card tone="accent" sx={{ p: 2.5 }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="subtitle2" sx={{ flex: 1 }}>Next appointment</Typography>
        <StatusChip tone="info" label={next.relative} />
      </Stack>
      <Typography variant={wide ? "h2" : "h3"} component="p" sx={{ mb: 1.5 }}>{next.when}</Typography>
      <Stack direction={wide ? "row" : "column"} useFlexGap flexWrap="wrap" columnGap={4} rowGap={0.75} sx={{ "& > *": { flexShrink: 0 } }}>
        {who && <Line icon={<Person />}>{who}</Line>}
        {next.where && <Line icon={<Place />}>{next.where}</Line>}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
        {next.where && <Button startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(next.where)}`} target="_blank" rel="noopener" sx={{ color: r.onSecondaryContainer, minHeight: 48, px: 2 }}>Directions</Button>}
        <Button startIcon={<CalendarMonth />} href={icsFor(next.title, next.start)} download="appointment.ics" sx={{ minHeight: 48, px: 2 }}>Add to calendar</Button>
      </Stack>
    </Card>
  );
}

// ---------- subpages ----------
function Appointments() {
  const source = useSource();
  const q = useAppointments();
  return (
    <Page title="Appointments" back>
      <QueryState q={q} what="Appointments" icon={<CalendarMonth />} provider={source.provider.name}>
        {(items) => {
          const upcoming = upcomingFirst(items);
          const past = items.filter((a) => !a.upcoming).sort((a, b) => b.start.localeCompare(a.start));
          return (
            <>
              <SectionTitle>Upcoming</SectionTitle>
              {upcoming.length ? upcoming.map((a) => (
                <Card key={a.id} title={a.when} action={<StatusChip tone="info" label={a.relative} />}>
                  <Stack spacing={0.75}>
                    <Typography variant="body2">{a.title}</Typography>
                    {a.who && <Line icon={<Person />}>{a.who}</Line>}
                    {a.where && <Line icon={<Place />}>{a.where}</Line>}
                    {a.instruction && <Line icon={<Info />}>{a.instruction}</Line>}
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                    {a.where && <Button startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(a.where)}`} target="_blank" rel="noopener">Directions</Button>}
                    <Button startIcon={<CalendarMonth />} href={icsFor(a.title, a.start)} download="appointment.ics">Add to calendar</Button>
                  </Stack>
                </Card>
              )) : <Typography color="text.secondary">No upcoming appointments.</Typography>}
              {past.length > 0 && (
                <>
                  <SectionTitle>Past</SectionTitle>
                  <ListCard label="Past appointments">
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
    <Page title="Prescriptions" back>
      <QueryState q={q} what="Prescriptions" icon={<Medication />} provider={source.provider.name}>
        {(items) => (
          <>
            {items.some((p) => p.active) && <SectionTitle>Active</SectionTitle>}
            {items.filter((p) => p.active).map((p) => (
              <Card key={p.id} title={p.name} action={<StatusChip tone="success" label="Active" />}>
                <Stack spacing={0.75}>
                  {p.how && <Line icon={<Medication />}>{p.how}</Line>}
                  {(p.repeats || p.validUntil) && <Line icon={<Autorenew />}>{[p.repeats, p.validUntil && `valid until ${p.validUntil}`].filter(Boolean).join(" · ")}</Line>}
                  {(p.prescriber || p.date) && <Line icon={<Person />}>{[p.prescriber, p.date].filter(Boolean).join(" · ")}</Line>}
                </Stack>
              </Card>
            ))}
            {items.some((p) => !p.active) && (
              <>
                <SectionTitle>Past</SectionTitle>
                <ListCard label="Past prescriptions">
                  {items.filter((p) => !p.active).map((p) => <Row key={p.id} icon={<Medication />} title={p.name} subtitle={p.date} trailing={<StatusChip tone="neutral" label="Completed" />} />)}
                </ListCard>
              </>
            )}
            <Note>To request a repeat, contact your clinic or pharmacy.</Note>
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
    <Page title="Referrals" back>
      <QueryState q={q} what="Referrals" icon={<Send />} provider={source.provider.name}>
        {(items) => (
          <>
            {items.some((r) => r.open) && <SectionTitle>Open</SectionTitle>}
            {items.filter((r) => r.open).map((r) => (
              <Card key={r.id} title={r.name} action={<StatusChip tone="info" label={r.status} />}>
                <Stack spacing={0.75}>
                  {r.to && <Line icon={<Send />}>To {r.to}</Line>}
                  {(r.from || r.date) && <Line icon={<Person />}>{["From " + (r.from || "your clinic"), r.date].filter(Boolean).join(" · ")}</Line>}
                </Stack>
              </Card>
            ))}
            {items.some((r) => !r.open) && (
              <>
                <SectionTitle>Closed</SectionTitle>
                <ListCard label="Closed referrals">
                  {items.filter((r) => !r.open).map((r) => <Row key={r.id} icon={<Send />} title={r.name} subtitle={[r.to, r.date].filter(Boolean).join(" · ")} trailing={<StatusChip tone="neutral" label={r.status} />} />)}
                </ListCard>
              </>
            )}
            <Note>Referrals are shown for information. Questions go to the clinic that made the referral.</Note>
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
    <Page title="Payments" back>
      {s.data ? <Note>Billing support is planned for a later version.</Note> : <NotAvailable what="Payments" provider={source.provider.name} icon={<CreditCard />} />}
    </Page>
  );
}

// ---------- overview (same pattern as History) ----------
function CareOverview() {
  const source = useSource();
  const navigate = useNavigate();
  const patient = usePatient();
  const appts = useAppointments();
  const rx = usePrescriptions();
  const refs = useReferrals();
  const billing = useSupports("Invoice");

  const upcoming = upcomingFirst(appts.data?.items ?? []);
  const activeRx = (rx.data?.items ?? []).filter((p) => p.active);
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const summary = <T,>(q: { data?: { supported: boolean; items: T[] } }, text: (items: T[]) => string) =>
    !q.data ? "Loading…" : !q.data.supported ? "Not shared by your provider" : text(q.data.items);

  const sections = [
    { title: "Appointments", icon: <CalendarMonth />, to: "appointments", sub: summary(appts, (i) => `${plural(i.filter((a) => a.upcoming).length, "upcoming", "upcoming")} · ${i.filter((a) => !a.upcoming).length} past`) },
    { title: "Prescriptions", icon: <Medication />, to: "prescriptions", sub: summary(rx, (i) => `${plural(i.filter((p) => p.active).length, "active", "active")} · ${i.filter((p) => !p.active).length} past`) },
    { title: "Referrals", icon: <Send />, to: "referrals", sub: summary(refs, (i) => `${i.filter((r) => r.open).length} open · ${i.filter((r) => !r.open).length} closed`) },
    { title: "Payments", icon: <CreditCard />, to: "payments", sub: billing.data === undefined ? "Loading…" : billing.data ? "Invoices and payments" : "Not shared by your provider" },
  ];

  return (
    <Page title="My care" subtitle={`${patientName(patient.data)} · from ${source.provider.name}`}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <NextAppointment next={upcoming[0]} loading={appts.isPending} />
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card title="Active prescriptions" action={<Button onClick={() => navigate("/care/prescriptions")}>All prescriptions</Button>}>
            {activeRx.length ? activeRx.map((p) => (
              <Row key={p.id} icon={<Medication />} title={p.name} subtitle={[p.repeats, p.validUntil && `valid until ${p.validUntil}`].filter(Boolean).join(" · ") || p.how} onClick={() => navigate("/care/prescriptions")} />
            )) : <Typography color="text.secondary" sx={{ px: 1 }}>{rx.isPending ? "Loading…" : "No active prescriptions."}</Typography>}
          </Card>
        </Grid>
      </Grid>
      <SectionTitle>Access health services</SectionTitle>
      <ListCard label="Access health services">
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
