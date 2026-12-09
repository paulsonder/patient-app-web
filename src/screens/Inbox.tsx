import { List } from "@mui/material";
import Science from "@mui/icons-material/Science";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Description from "@mui/icons-material/Description";
import InboxIcon from "@mui/icons-material/Inbox";
import { Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useResources } from "../session";
import { byDateDesc, formatDate, isLab, toAppointment, toDocument, toResult } from "../fhir/mappers";
import { EmptyState, LoadingRows, Note, Page, Row } from "../components/ui";

// The inbox is built from recent record changes. A provider-side notice feed
// (FHIR Communication) can be added once a server supports it.
export default function Inbox() {
  const navigate = useNavigate();
  const results = useResources<fhir4.Observation, ReturnType<typeof toResult>>("Observation", toResult, { query: "category=laboratory&_sort=-date&_count=20", filter: isLab });
  const appts = useResources("Appointment", toAppointment);
  const docs = useResources("DocumentReference", toDocument);
  if (results.isPending || appts.isPending || docs.isPending) return <Page title="Inbox"><LoadingRows /></Page>;

  const items: { key: string; date: string; icon: JSX.Element; title: string; sub: string; to: string }[] = [];
  const recentResults = (results.data?.items ?? []).slice().sort(byDateDesc);
  if (recentResults[0]) {
    const sameDay = recentResults.filter((r) => r.date === recentResults[0]!.date);
    items.push({ key: "res", date: recentResults[0].rawDate, icon: <Science />, title: "New lab results", sub: `${sameDay[0]!.name}${sameDay.length > 1 ? ` and ${sameDay.length - 1} more` : ""}`, to: "/health/results" });
  }
  const next = (appts.data?.items ?? []).filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) items.push({ key: "appt", date: new Date().toISOString(), icon: <CalendarMonth />, title: "Appointment reminder", sub: next.when, to: "/care/appointments" });
  for (const d of (docs.data?.items ?? []).slice().sort(byDateDesc).slice(0, 3)) items.push({ key: d.id, date: d.rawDate, icon: <Description />, title: "New document", sub: d.title, to: "/health/documents" });

  return (
    <Page title="Inbox">
      {items.length ? (
        <List disablePadding>
          {items.map((i) => <Row key={i.key} icon={i.icon} iconTone="accent" title={i.title} subtitle={i.sub} trailing={<Typography variant="overline" color="text.secondary">{formatDate(i.date, { day: "numeric", month: "short" })}</Typography>} onClick={() => navigate(i.to)} chevron={false} />)}
        </List>
      ) : (
        <EmptyState icon={<InboxIcon />} title="Nothing new" body="We’ll show new results, documents and reminders here." />
      )}
      <Note>Notices are read-only. To reply, contact your clinic directly.</Note>
    </Page>
  );
}
