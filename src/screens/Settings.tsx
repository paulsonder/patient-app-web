import { Avatar, Box, List, ListItemButton, MenuItem, Select, Stack, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import LocalHospital from "@mui/icons-material/LocalHospital";
import Palette from "@mui/icons-material/Palette";
import Language from "@mui/icons-material/Language";
import Info from "@mui/icons-material/Info";
import Logout from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { usePatient, usePatients, useSession, useSource } from "../session";
import Group from "@mui/icons-material/Group";
import { initials, patientName } from "../fhir/mappers";
import { Page, Row, SectionLabel } from "../components/ui";
import { useThemeMode } from "../theme/ThemeMode";
import { themes, type ThemeName } from "../theme/tokens";

export default function Settings() {
  const r = useTheme().roles;
  const source = useSource();
  const patient = usePatient();
  const { signOut } = useSession();
  const { name: themeName, setName } = useThemeMode();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const name = patientName(patient.data);
  const people = usePatients();
  return (
    <Page title="Settings" back>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 1 }}>
        <Avatar sx={{ width: 56, height: 56, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, fontSize: 22 }}>{initials(name)}</Avatar>
        <Box>
          <Typography variant="h4" component="p">{name}</Typography>
          <Typography variant="body2" color="text.secondary">Connected to {source.provider.name}</Typography>
        </Box>
      </Stack>
      <SectionLabel>Your account</SectionLabel>
      <Row icon={<Group />} title="People you can see" subtitle={people.data?.map((p) => (p.isSelf ? "You" : p.name)).join(", ") ?? "…"} />
      <Row icon={<LocalHospital />} title="Connected provider" subtitle={source.kind === "demo" ? `${source.provider.name} (synthetic data)` : source.provider.name} />
      <SectionLabel>Preferences</SectionLabel>
      <Row icon={<Language />} title="Language" subtitle="English — more languages are planned" />
      <Row
        icon={<Palette />}
        title="Theme"
        subtitle="Colour scheme"
        trailing={
          <Select size="small" value={themeName} onChange={(e) => setName(e.target.value as ThemeName)} aria-label="Theme">
            {(Object.keys(themes) as ThemeName[]).map((t) => <MenuItem key={t} value={t}>{themes[t].label}</MenuItem>)}
          </Select>
        }
      />
      <SectionLabel>About</SectionLabel>
      <Row icon={<Info />} title="Open-source licence" subtitle="Apache 2.0 · version 0.1.0" />
      <List disablePadding>
        <ListItemButton
          onClick={() => {
            qc.clear();
            signOut();
            navigate("/", { replace: true });
          }}
          sx={{ gap: 2, px: 2, color: r.error, borderRadius: 3 }}
        >
          <Logout />
          <Typography>Sign out</Typography>
        </ListItemButton>
      </List>
    </Page>
  );
}
