import { Avatar, Box, List, ListItemButton, Stack, Typography } from "@mui/material";
import { Group, Info, Language, LocalHospital, Logout } from "../components/icons";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { usePatient, usePatients, useSession, useSource } from "../session";
import { initials, patientName } from "../fhir/mappers";
import { Page, Row, SectionLabel } from "../components/ui";
import { t } from "../i18n";
import LanguageMenu from "../components/LanguageMenu";

export default function Settings() {
  const r = useTheme().roles;
  const source = useSource();
  const patient = usePatient();
  const { signOut } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const name = patientName(patient.data);
  const people = usePatients();
  return (
    <Page title={t("Settings")} back>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 1 }}>
        <Avatar sx={{ width: 56, height: 56, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, fontSize: 22 }}>{initials(name)}</Avatar>
        <Box>
          <Typography variant="h4" component="p">{name}</Typography>
          <Typography variant="body2" color="text.secondary">{t("Connected to {provider}", { provider: source.provider.name })}</Typography>
        </Box>
      </Stack>
      <SectionLabel>{t("Your account")}</SectionLabel>
      <Row icon={<Group />} title={t("People you can see")} subtitle={people.data?.map((p) => (p.isSelf ? t("You") : p.name)).join(", ") ?? "…"} />
      <Row icon={<LocalHospital />} title={t("Connected provider")} subtitle={source.kind === "demo" ? t("{provider} (synthetic data)", { provider: source.provider.name }) : source.provider.name} />
      <SectionLabel>{t("Preferences")}</SectionLabel>
      <List disablePadding>
        <LanguageMenu trigger={(open, current) => <Row icon={<Language />} title={t("Language")} subtitle={current} onClick={(e) => open(e.currentTarget)} />} />
      </List>
      <SectionLabel>{t("About")}</SectionLabel>
      <Row icon={<Info />} title={t("Open-source licence")} subtitle={t("Apache 2.0 · version {v}", { v: "0.1.0" })} />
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
          <Typography>{t("Sign out")}</Typography>
        </ListItemButton>
      </List>
    </Page>
  );
}
