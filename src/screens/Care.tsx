import { Button, Stack, Tab, Tabs, Typography } from "@mui/material";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Medication from "@mui/icons-material/Medication";
import Send from "@mui/icons-material/Send";
import CreditCard from "@mui/icons-material/CreditCard";
import Person from "@mui/icons-material/Person";
import Place from "@mui/icons-material/Place";
import Info from "@mui/icons-material/Info";
import Autorenew from "@mui/icons-material/Autorenew";
import { useNavigate, useParams } from "react-router-dom";
import { useResources, useSource } from "../session";
import { toAppointment, toPrescription, toReferral } from "../fhir/mappers";
import { Card, Note, NotAvailable, Page, QueryState, Row, SectionLabel, StatusChip } from "../components/ui";
import { useSupports } from "../session";

const tabs = ["appointments", "prescriptions", "referrals", "payments"] as const;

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

function Appointments() {
  const source = useSource();
  const q = useResources("Appointment", toAppointment);
  return (
    <QueryState q={q} what="Appointments" icon={<CalendarMonth />} provider={source.provider.name}>
      {(items) => {
        const upcoming = items.filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start));
        const past = items.filter((a) => !a.upcoming).sort((a, b) => b.start.localeCompare(a.start));
        return (
          <>
            <SectionLabel>Upcoming</SectionLabel>
            {upcoming.length ? upcoming.map((a) => (
              <Card key={a.id} title={a.when} action={<StatusChip tone="info" label={a.relative} />}>
                <Stack spacing={0.75}>
                  <Typography variant="body2">{a.title}</Typography>
                  {a.who && <Line icon={<Person />}>{a.who}</Line>}
                  {a.where && <Line icon={<Place />}>{a.where}</Line>}
                  {a.instruction && <Line icon={<Info />}>{a.instruction}</Line>}
                </Stack>
                <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                  {a.where && <Button variant="contained" color="secondary" startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(a.where)}`} target="_blank" rel="noopener">Directions</Button>}
                  <Button startIcon={<CalendarMonth />} href={icsFor(a.title, a.start)} download="appointment.ics">Add to calendar</Button>
                </Stack>
              </Card>
            )) : <Typography color="text.secondary" sx={{ px: 1 }}>No upcoming appointments.</Typography>}
            {past.length > 0 && <SectionLabel>Past</SectionLabel>}
            {past.map((a) => <Row key={a.id} title={a.when} subtitle={a.who || a.title} trailing={<StatusChip tone="neutral" label={a.status} />} />)}
          </>
        );
      }}
    </QueryState>
  );
}

function Prescriptions() {
  const source = useSource();
  const q = useResources("MedicationRequest", toPrescription);
  return (
    <QueryState q={q} what="Prescriptions" icon={<Medication />} provider={source.provider.name}>
      {(items) => (
        <>
          <SectionLabel>Active</SectionLabel>
          {items.filter((p) => p.active).map((p) => (
            <Card key={p.id} title={p.name} action={<StatusChip tone="success" label="Active" />}>
              <Stack spacing={0.75}>
                {p.how && <Line icon={<Medication />}>{p.how}</Line>}
                {(p.repeats || p.validUntil) && <Line icon={<Autorenew />}>{[p.repeats, p.validUntil && `valid until ${p.validUntil}`].filter(Boolean).join(" · ")}</Line>}
                {(p.prescriber || p.date) && <Line icon={<Person />}>{[p.prescriber, p.date].filter(Boolean).join(" · ")}</Line>}
              </Stack>
            </Card>
          ))}
          {items.some((p) => !p.active) && <SectionLabel>Past</SectionLabel>}
          {items.filter((p) => !p.active).map((p) => <Row key={p.id} title={p.name} subtitle={p.date} trailing={<StatusChip tone="neutral" label="Completed" />} />)}
          <Note>To request a repeat, contact your clinic or pharmacy.</Note>
        </>
      )}
    </QueryState>
  );
}

function Referrals() {
  const source = useSource();
  const q = useResources<fhir4.ServiceRequest, ReturnType<typeof toReferral>>("ServiceRequest", toReferral);
  return (
    <QueryState q={q} what="Referrals" icon={<Send />} provider={source.provider.name}>
      {(items) => (
        <>
          {items.filter((r) => r.open).map((r) => (
            <Card key={r.id} title={r.name} action={<StatusChip tone="info" label={r.status} />}>
              <Stack spacing={0.75}>
                {r.to && <Line icon={<Send />}>To {r.to}</Line>}
                {(r.from || r.date) && <Line icon={<Person />}>{["From " + (r.from || "your clinic"), r.date].filter(Boolean).join(" · ")}</Line>}
              </Stack>
            </Card>
          ))}
          {items.some((r) => !r.open) && <SectionLabel>Closed</SectionLabel>}
          {items.filter((r) => !r.open).map((r) => <Row key={r.id} title={r.name} subtitle={[r.to, r.date].filter(Boolean).join(" · ")} trailing={<StatusChip tone="neutral" label={r.status} />} />)}
          <Note>Referrals are shown for information. Questions go to the clinic that made the referral.</Note>
        </>
      )}
    </QueryState>
  );
}

function Payments() {
  const source = useSource();
  const s = useSupports("Invoice");
  if (s.data === false || s.data === undefined) return <NotAvailable what="Payments" provider={source.provider.name} icon={<CreditCard />} />;
  return <Note>Billing support is planned for a later version.</Note>;
}

export default function Care() {
  const { tab = "appointments" } = useParams();
  const navigate = useNavigate();
  const idx = Math.max(0, tabs.indexOf(tab as (typeof tabs)[number]));
  return (
    <Page title="My care">
      <Tabs value={idx} onChange={(_, i) => navigate(`/care/${tabs[i]}`, { replace: true })} variant="scrollable" allowScrollButtonsMobile sx={{ borderBottom: 1, borderColor: "divider", mx: { xs: -2, md: 0 } }}>
        {tabs.map((t) => <Tab key={t} label={t[0]!.toUpperCase() + t.slice(1)} sx={{ minWidth: 0, px: 1, textTransform: "none" }} />)}
      </Tabs>
      {idx === 0 && <Appointments />}
      {idx === 1 && <Prescriptions />}
      {idx === 2 && <Referrals />}
      {idx === 3 && <Payments />}
    </Page>
  );
}
