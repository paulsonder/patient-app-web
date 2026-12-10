import { Typography } from "@mui/material";
import { CalendarMonth, Description, Inbox as InboxIcon, Science } from "../components/icons";
import { useNavigate } from "react-router-dom";
import { useResources } from "../session";
import { byDateDesc, formatDate, isLab, toAppointment, toDocument, toResult } from "../fhir/mappers";
import { EmptyState, ListCard, LoadingRows, Note, Page, Row } from "../components/ui";
import { t } from "../i18n";

// The inbox is built from recent record changes. A provider-side notice feed
// (FHIR Communication) can be added once a server supports it.
export default function Inbox() {
  const navigate = useNavigate();
  const results = useResources<fhir4.Observation, ReturnType<typeof toResult>>("Observation", toResult, { query: "category=laboratory&_sort=-date&_count=20", filter: isLab });
  const appts = useResources("Appointment", toAppointment);
  const docs = useResources("DocumentReference", toDocument);
  if (results.isPending || appts.isPending || docs.isPending) return <Page title={t("Inbox")}><LoadingRows /></Page>;

  const items: { key: string; date: string; icon: JSX.Element; title: string; sub: string; to: string }[] = [];
  const recentResults = (results.data?.items ?? []).slice().sort(byDateDesc);
  if (recentResults[0]) {
    const sameDay = recentResults.filter((r) => r.date === recentResults[0]!.date);
    items.push({ key: "res", date: recentResults[0].rawDate, icon: <Science />, title: t("New lab results"), sub: sameDay.length > 1 ? t("{name} and {n} more", { name: sameDay[0]!.name, n: sameDay.length - 1 }) : sameDay[0]!.name, to: "/health/results" });
  }
  const next = (appts.data?.items ?? []).filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) items.push({ key: "appt", date: new Date().toISOString(), icon: <CalendarMonth />, title: t("Appointment reminder"), sub: next.when, to: "/care/appointments" });
  for (const d of (docs.data?.items ?? []).slice().sort(byDateDesc).slice(0, 3)) items.push({ key: d.id, date: d.rawDate, icon: <Description />, title: t("New document"), sub: d.title, to: "/health/documents" });

  return (
    <Page title={t("Inbox")}>
      {items.length ? (
        <ListCard label={t("Inbox")}>
          {items.map((i) => <Row key={i.key} icon={i.icon} iconTone="accent" title={i.title} subtitle={i.sub} trailing={<Typography variant="overline" color="text.secondary">{formatDate(i.date, { day: "numeric", month: "short" })}</Typography>} onClick={() => navigate(i.to)} chevron={false} />)}
        </ListCard>
      ) : (
        <EmptyState icon={<InboxIcon />} title={t("Nothing new")} body={t("We’ll show new results, documents and reminders here.")} />
      )}
      <Note>{t("Notices are read-only. To reply, contact your clinic directly.")}</Note>
    </Page>
  );
}
