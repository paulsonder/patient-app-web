import { useState } from "react";
import { Avatar, Box, Button, ButtonBase, Dialog, DialogContent, DialogTitle, Grid2 as Grid, List, ListItemButton, Paper, Skeleton, Stack, Typography } from "@mui/material";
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
import { useNavigate } from "react-router-dom";
import { useSource, usePatient, useResources } from "../session";
import { initials, patientName, toAllergy, toAppointment, toCondition, toImmunization, toMedicationStatement, toResult, isLab, byDateDesc } from "../fhir/mappers";
import { Card, IconBubble, Note, StatusChip } from "../components/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function PatientSwitcher({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const r = useTheme().roles;
  const navigate = useNavigate();
  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-label={`Viewing ${name}. Switch person`} sx={{ borderRadius: 6, bgcolor: r.surfaceContainerHigh, p: 0.5, pr: 1, gap: 0.5 }}>
        <Avatar sx={{ bgcolor: r.primaryContainer, color: r.onPrimaryContainer, width: 40, height: 40, fontSize: 16, fontWeight: 500 }}>{initials(name)}</Avatar>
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

export default function Home() {
  const source = useSource();
  const navigate = useNavigate();
  const r = useTheme().roles;
  const patient = usePatient();
  const appts = useResources<fhir4.Appointment, ReturnType<typeof toAppointment>>("Appointment", toAppointment);
  const allergies = useResources("AllergyIntolerance", toAllergy);
  const conditions = useResources("Condition", toCondition);
  const meds = useResources("MedicationStatement", toMedicationStatement);
  const imms = useResources("Immunization", toImmunization);
  const results = useResources<fhir4.Observation, ReturnType<typeof toResult>>("Observation", toResult, { query: "category=laboratory&_sort=-date&_count=50", filter: isLab });
  const name = patientName(patient.data);
  const next = appts.data?.items.filter((a) => a.upcoming).sort((a, b) => a.start.localeCompare(b.start))[0];
  const latest = (results.data?.items ?? []).slice().sort(byDateDesc).slice(0, 3);
  const count = (q: { data?: { supported: boolean; items: unknown[] } }) => (q.data?.supported ? q.data.items.length : undefined);

  const tiles = [
    { label: "Allergies", icon: <Warning />, n: count(allergies), sub: allergies.data?.items.filter((a) => a.tone === "error").length ? `${allergies.data.items.filter((a) => a.tone === "error").length} high risk` : "recorded", to: "/health/allergies" },
    { label: "Conditions", icon: <Assignment />, n: conditions.data?.items.filter((c) => c.active).length, sub: "active", to: "/health/conditions" },
    { label: "Medications", icon: <Medication />, n: meds.data?.items.filter((m) => m.active).length, sub: "active", to: "/health/medications" },
    { label: "Immunizations", icon: <Vaccines />, n: count(imms), sub: "recorded", to: "/health/immunizations" },
  ];

  return (
    <Box component="main" sx={{ maxWidth: 960, mx: "auto", px: { xs: 2, md: 0 }, pt: { xs: 3, md: 4 }, pb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2" color="text.secondary">{greeting()}</Typography>
          <Typography variant="h2" component="h1">{patient.isPending ? <Skeleton width={160} /> : name}</Typography>
        </Box>
        <PatientSwitcher name={name} />
      </Stack>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, mb: 2.5 }}>
        From {source.provider.name}
      </Typography>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2.5}>
            {appts.isPending ? (
              <Skeleton variant="rounded" height={180} sx={{ borderRadius: 4 }} />
            ) : next ? (
              <Card tone="accent">
                <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ flex: 1 }}>Next appointment</Typography>
                  <StatusChip tone="info" label={next.relative} />
                </Stack>
                <Typography variant="h3" component="p" sx={{ mb: 1 }}>{next.when}</Typography>
                {next.who && <Stack direction="row" spacing={1.5} sx={{ color: "inherit", opacity: 0.85 }}><Person fontSize="small" /><Typography variant="body2">{next.who}</Typography></Stack>}
                {next.where && <Stack direction="row" spacing={1.5} sx={{ mt: 0.5, opacity: 0.85 }}><Place fontSize="small" /><Typography variant="body2">{next.where}</Typography></Stack>}
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  {next.where && <Button variant="contained" color="inherit" startIcon={<Place />} href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(next.where)}`} target="_blank" rel="noopener" sx={{ bgcolor: r.surfaceContainerLow, color: r.onSecondaryContainer }}>Directions</Button>}
                  <Button startIcon={<CalendarMonth />} onClick={() => navigate("/care/appointments")} sx={{ color: r.onSecondaryContainer }}>All appointments</Button>
                </Stack>
              </Card>
            ) : (
              <Card title="Appointments"><Typography color="text.secondary">No upcoming appointments.</Typography></Card>
            )}

            <Card title="Latest results" action={<Button onClick={() => navigate("/health/results")}>See all</Button>}>
              {results.isPending ? <Skeleton height={80} /> : latest.length ? latest.map((res) => (
                <ButtonBase key={res.id} onClick={() => navigate(`/health/results/${encodeURIComponent(res.code)}`)} sx={{ width: "100%", textAlign: "left", py: 1.5, gap: 1.5, borderRadius: 2 }}>
                  <Box sx={{ flex: 1 }}><Typography>{res.name}</Typography><Typography variant="caption" color="text.secondary">{res.date}</Typography></Box>
                  <Typography variant="h4" component="span">{res.display}</Typography>
                  {res.flag && <StatusChip tone={res.tone} label={res.flag} />}
                </ButtonBase>
              )) : <Typography color="text.secondary">No results yet.</Typography>}
            </Card>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Typography variant="h4" component="h2" sx={{ mb: 1.5 }}>My health summary</Typography>
          <Grid container spacing={1.5}>
            {tiles.map((t) => (
              <Grid size={6} key={t.label}>
                <Paper component={ButtonBase} onClick={() => navigate(t.to)} sx={{ p: 2, borderRadius: 4, width: "100%", display: "block", textAlign: "left", bgcolor: r.surfaceContainerLow }}>
                  <IconBubble icon={t.icon} size={36} />
                  <Stack direction="row" alignItems="baseline" spacing={0.75} sx={{ mt: 1 }}>
                    <Typography variant="h2" component="span">{t.n ?? "–"}</Typography>
                    <Typography variant="caption" color="text.secondary">{t.n === undefined ? "not shared" : t.sub}</Typography>
                  </Stack>
                  <Typography variant="subtitle2" color="text.secondary">{t.label}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
}
