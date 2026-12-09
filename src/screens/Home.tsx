import { useState, type ReactNode } from "react";
import { Avatar, Box, Button, ButtonBase, Dialog, DialogContent, DialogTitle, Grid2 as Grid, IconButton, List, ListItemButton, Paper, Skeleton, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Person from "@mui/icons-material/Person";
import Place from "@mui/icons-material/Place";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Warning from "@mui/icons-material/Warning";
import Assignment from "@mui/icons-material/Assignment";
import Medication from "@mui/icons-material/Medication";
import Vaccines from "@mui/icons-material/Vaccines";
import Settings from "@mui/icons-material/Settings";
import CheckCircle from "@mui/icons-material/CheckCircle";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Description from "@mui/icons-material/Description";
import Download from "@mui/icons-material/Download";
import { useNavigate } from "react-router-dom";
import { useSource, usePatient, useResources } from "../session";
import { initials, patientName, toAllergy, toAppointment, toCondition, toDocument, toImmunization, toMedicationStatement, toResult, isLab, byDateDesc, type AppointmentVM, type ResultVM } from "../fhir/mappers";
import { Card, IconBubble, Note, StatusChip } from "../components/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function icsFor(title: string, start: string) {
  const dt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const s = new Date(start);
  const e = new Date(s.getTime() + 30 * 60000);
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(`BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nDTSTART:${dt(s)}\nDTEND:${dt(e)}\nSUMMARY:${title}\nEND:VEVENT\nEND:VCALENDAR`)}`;
}
const mapsUrl = (where: string) => `https://www.openstreetmap.org/search?query=${encodeURIComponent(where)}`;

export function PatientSwitcher({ name, detailed }: { name: string; detailed?: boolean }) {
  const [open, setOpen] = useState(false);
  const r = useTheme().roles;
  const navigate = useNavigate();
  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-label={`Viewing ${name}. Switch person`} sx={{ borderRadius: 7, bgcolor: r.surfaceContainerHigh, p: 0.5, pr: detailed ? 1.5 : 1, gap: 1 }}>
        <Avatar sx={{ bgcolor: r.primaryContainer, color: r.onPrimaryContainer, width: 40, height: 40, fontSize: 16, fontWeight: 500 }}>{initials(name)}</Avatar>
        {detailed && (
          <Box sx={{ textAlign: "left" }}>
            <Typography variant="subtitle2" component="span" sx={{ display: "block" }}>{name}</Typography>
            <Typography variant="caption" color="text.secondary">Switch person</Typography>
          </Box>
        )}
        <ExpandMore />
      </ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 7, bgcolor: r.surfaceContainerLow } }}>
        <DialogTitle>Whose record?</DialogTitle>
        <DialogContent sx={{ px: 0 }}>
          <List>
            <ListItemButton selected sx={{ gap: 2, px: 3, "&.Mui-selected": { bgcolor: r.secondaryContainer } }}>
              <Avatar sx={{ bgcolor: r.primaryContainer, color: r.onPrimaryContainer }}>{initials(name)}</Avatar>
              <Box sx={{ flex: 1 }}><Typography>{name}</Typography><Typography variant="body2" color="text.secondary">You</Typography></Box>
              <CheckCircle sx={{ color: r.primary }} />
            </ListItemButton>
            <ListItemButton sx={{ gap: 2, px: 3 }} onClick={() => navigate("/settings")}>
              <Settings sx={{ color: "text.secondary" }} />
              <Typography sx={{ flex: 1 }}>Settings</Typography>
            </ListItemButton>
          </List>
          <Box sx={{ px: 3 }}><Note>Who you can see is set by your provider. Ask them to add someone, such as a child.</Note></Box>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- shared data ----------
function useHomeData() {
  const patient = usePatient();
  const appts = useResources<fhir4.Appointment, AppointmentVM>("Appointment", toAppointment);
  const allergies = useResources("AllergyIntolerance", toAllergy);
  const conditions = useResources("Condition", toCondition);
  const meds = useResources("MedicationStatement", toMedicationStatement);
  const imms = useResources("Immunization", toImmunization);
  const docs = useResources("DocumentReference", toDocument);
  const results = useResources<fhir4.Observation, ResultVM>("Observation", toResult, { query: "category=laboratory&_sort=-date&_count=50", filter: isLab });
  const name = patientName(patient.data);
  const next = appts.data?.items.filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start))[0];
  const sortedResults = (results.data?.items ?? []).slice().sort(byDateDesc);
  const latestDate = sortedResults[0]?.date;
  const latestPanel = sortedResults.filter((r) => r.date === latestDate);
  const recentDocs = (docs.data?.items ?? []).slice().sort(byDateDesc).slice(0, 3);
  const highRisk = allergies.data?.items.filter((a) => a.tone === "error").length ?? 0;
  const supported = (q: { data?: { supported: boolean } }) => q.data?.supported !== false;
  const summary = [
    { label: "Allergies", icon: <Warning />, n: allergies.data?.items.length, sub: highRisk ? `${highRisk} high risk` : "recorded", alert: highRisk > 0, ok: supported(allergies), to: "/health/allergies" },
    { label: "Conditions", icon: <Assignment />, n: conditions.data?.items.filter((c) => c.active).length, sub: "active", alert: false, ok: supported(conditions), to: "/health/conditions" },
    { label: "Medications", icon: <Medication />, n: meds.data?.items.filter((m) => m.active).length, sub: "active", alert: false, ok: supported(meds), to: "/health/medications" },
    { label: "Immunizations", icon: <Vaccines />, n: imms.data?.items.length, sub: "recorded", alert: false, ok: supported(imms), to: "/health/immunizations" },
  ];
  return { patient, appts, results, docs, name, next, sortedResults, latestDate, latestPanel, recentDocs, summary };
}
type HomeData = ReturnType<typeof useHomeData>;

function InfoLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ opacity: 0.85, "& svg": { fontSize: 20 } }}>
      {icon}
      <Typography variant="body2">{children}</Typography>
    </Stack>
  );
}

function AppointmentCard({ d, wide }: { d: HomeData; wide: boolean }) {
  const r = useTheme().roles;
  const navigate = useNavigate();
  if (d.appts.isPending) return <Skeleton variant="rounded" height={wide ? 200 : 180} sx={{ borderRadius: 4 }} />;
  const next = d.next;
  if (!next) return <Card title="Appointments"><Typography color="text.secondary">No upcoming appointments.</Typography></Card>;
  return (
    <Card tone="accent" sx={{ p: wide ? 2.5 : 2 }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="subtitle2" sx={{ flex: 1 }}>Next appointment</Typography>
        <StatusChip tone="info" label={next.relative} />
      </Stack>
      <Typography variant={wide ? "h2" : "h3"} component="p" sx={{ mb: 1 }}>{next.when}</Typography>
      <Stack direction={wide ? "row" : "column"} spacing={wide ? 4 : 0.5}>
        {next.who && <InfoLine icon={<Person />}>{next.who}</InfoLine>}
        {next.where && <InfoLine icon={<Place />}>{next.where}</InfoLine>}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
        {next.where && <Button variant={wide ? "text" : "contained"} color={wide ? "inherit" : "secondary"} startIcon={<Place />} href={mapsUrl(next.where)} target="_blank" rel="noopener" sx={wide ? { color: r.onSecondaryContainer } : { bgcolor: r.surfaceContainerLow }}>Directions</Button>}
        {wide ? (
          <Button startIcon={<CalendarMonth />} href={icsFor(next.title, next.start)} download="appointment.ics" sx={{ color: r.onSecondaryContainer }}>Add to calendar</Button>
        ) : (
          <Button startIcon={<CalendarMonth />} onClick={() => navigate("/care/appointments")} sx={{ color: r.onSecondaryContainer }}>All appointments</Button>
        )}
      </Stack>
    </Card>
  );
}

// ---------- desktop (matches Figma D1) ----------
function DesktopHome({ d }: { d: HomeData }) {
  const source = useSource();
  const navigate = useNavigate();
  const r = useTheme().roles;
  const first = d.patient.data?.name?.[0]?.given?.[0] ?? d.name.split(" ")[0];
  const cell = { borderColor: r.outlineVariant, px: 0, py: 1.75 };
  return (
    <Box component="main" sx={{ maxWidth: 1248, pt: 4, pb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h1">{d.patient.isPending ? <Skeleton width={280} /> : `${greeting()}, ${first}`}</Typography>
          <Typography variant="body2" color="text.secondary">From {source.provider.name}</Typography>
        </Box>
        <PatientSwitcher name={d.name} detailed />
      </Stack>
      <Stack direction="row" spacing={3} alignItems="flex-start">
        <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
          <AppointmentCard d={d} wide />
          <Card sx={{ p: 2.5 }} title={d.latestDate ? `Latest results · ${d.latestDate}` : "Latest results"} action={<Button onClick={() => navigate("/health/results")}>All results</Button>}>
            {d.results.isPending ? (
              <Skeleton height={160} />
            ) : d.latestPanel.length ? (
              <Table size="small" aria-label="Latest results">
                <TableHead>
                  <TableRow>
                    {["Test", "Result", "Typical range", "Flag"].map((h, i) => (
                      <TableCell key={h} sx={{ ...cell, py: 1, color: "text.secondary", fontSize: 12, fontWeight: 500, width: i === 0 ? "auto" : i === 3 ? 100 : 176 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {d.latestPanel.map((res) => (
                    <TableRow key={res.id} hover onClick={() => navigate(`/health/results/${encodeURIComponent(res.code)}`)} sx={{ cursor: "pointer", "&:last-child td": { borderBottom: 0 } }}>
                      <TableCell sx={{ ...cell, fontSize: 16 }}>{res.name}</TableCell>
                      <TableCell sx={{ ...cell, fontSize: 16, fontWeight: 500 }}>{res.display}</TableCell>
                      <TableCell sx={{ ...cell, color: "text.secondary" }}>{res.range}</TableCell>
                      <TableCell sx={cell}>{res.flag && <StatusChip tone={res.tone} label={res.flag} />}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Typography color="text.secondary">No results yet.</Typography>
            )}
          </Card>
        </Stack>
        <Stack spacing={3} sx={{ width: 420, flexShrink: 0 }}>
          <Card title="My health summary" sx={{ p: 2.5 }}>
            {d.summary.map((s) => (
              <ButtonBase key={s.label} onClick={() => navigate(s.to)} sx={{ width: "100%", textAlign: "left", gap: 2, py: 1, borderRadius: 3 }}>
                <IconBubble icon={s.icon} />
                <Box sx={{ flex: 1 }}>
                  <Typography>{s.label}</Typography>
                  <Typography variant="body2" color="text.secondary">{s.ok ? s.sub : "not shared"}</Typography>
                </Box>
                <Typography variant="h2" component="span">{s.ok ? s.n ?? "–" : "–"}</Typography>
                {s.alert && <StatusChip tone="error" label="!" />}
                <ChevronRight sx={{ color: "text.secondary" }} />
              </ButtonBase>
            ))}
          </Card>
          <Card title="Recent documents" sx={{ p: 2.5 }}>
            {d.docs.isPending ? <Skeleton height={120} /> : d.recentDocs.length ? d.recentDocs.map((doc) => (
              <Stack key={doc.id} direction="row" spacing={2} alignItems="center" sx={{ py: 1 }}>
                <Description sx={{ color: "text.secondary" }} />
                <Box sx={{ flex: 1 }}>
                  <Typography>{doc.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{doc.date}</Typography>
                </Box>
                <IconButton aria-label={`Download ${doc.title}`} disabled={!doc.url} href={doc.url ?? ""} target="_blank" rel="noopener" onClick={doc.url ? undefined : () => navigate("/health/documents")}>
                  <Download />
                </IconButton>
              </Stack>
            )) : <Typography color="text.secondary">No documents yet.</Typography>}
          </Card>
        </Stack>
      </Stack>
    </Box>
  );
}

// ---------- phone (matches Figma 02) ----------
function PhoneHome({ d }: { d: HomeData }) {
  const source = useSource();
  const navigate = useNavigate();
  const r = useTheme().roles;
  return (
    <Box component="main" sx={{ px: 2, pt: 3, pb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2" color="text.secondary">{greeting()}</Typography>
          <Typography variant="h2" component="h1">{d.patient.isPending ? <Skeleton width={160} /> : d.name}</Typography>
        </Box>
        <PatientSwitcher name={d.name} />
      </Stack>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, mb: 2.5 }}>From {source.provider.name}</Typography>
      <Stack spacing={2.5}>
        <AppointmentCard d={d} wide={false} />
        <Box>
          <Typography variant="h4" component="h2" sx={{ mb: 1.5 }}>My health summary</Typography>
          <Grid container spacing={1.5}>
            {d.summary.map((t) => (
              <Grid size={6} key={t.label}>
                <Paper component={ButtonBase} onClick={() => navigate(t.to)} sx={{ p: 2, borderRadius: 4, width: "100%", display: "block", textAlign: "left", bgcolor: r.surfaceContainerLow }}>
                  <IconBubble icon={t.icon} size={36} />
                  <Stack direction="row" alignItems="baseline" spacing={0.75} sx={{ mt: 1 }}>
                    <Typography variant="h2" component="span">{t.ok ? t.n ?? "–" : "–"}</Typography>
                    <Typography variant="caption" color="text.secondary">{t.ok ? t.sub : "not shared"}</Typography>
                  </Stack>
                  <Typography variant="subtitle2" color="text.secondary">{t.label}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
        <Card title="Latest results" action={<Button onClick={() => navigate("/health/results")}>See all</Button>}>
          {d.results.isPending ? <Skeleton height={80} /> : d.sortedResults.length ? d.sortedResults.slice(0, 3).map((res) => (
            <ButtonBase key={res.id} onClick={() => navigate(`/health/results/${encodeURIComponent(res.code)}`)} sx={{ width: "100%", textAlign: "left", py: 1.5, gap: 1.5, borderRadius: 2 }}>
              <Box sx={{ flex: 1 }}><Typography>{res.name}</Typography><Typography variant="caption" color="text.secondary">{res.date}</Typography></Box>
              <Typography variant="h4" component="span">{res.display}</Typography>
              {res.flag && <StatusChip tone={res.tone} label={res.flag} />}
            </ButtonBase>
          )) : <Typography color="text.secondary">No results yet.</Typography>}
        </Card>
      </Stack>
    </Box>
  );
}

export default function Home() {
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  const d = useHomeData();
  return wide ? <DesktopHome d={d} /> : <PhoneHome d={d} />;
}
