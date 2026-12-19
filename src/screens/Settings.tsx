import { Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, List, ListItemButton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useState } from "react";
import { Close, Contrast, Description, Group, Info, Language, License, LocalHospital, Logout } from "../components/icons";
import { terminologyNotices } from "../terminologyNotices";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { usePatient, usePatients, useSession, useSource } from "../session";
import { initials, patientName } from "../fhir/mappers";
import { Page, Row, SectionLabel } from "../components/ui";
import { t } from "../i18n";
import LanguageMenu from "../components/LanguageMenu";
import ChoiceMenu from "../components/ChoiceMenu";
import { useThemePreference, type ThemePreference } from "../theme/ThemeMode";

export default function Settings() {
  const r = useTheme().roles;
  const source = useSource();
  const patient = usePatient();
  const { signOut } = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const name = patientName(patient.data);
  const people = usePatients();
  const { preference, resolved, setPreference } = useThemePreference();
  const [notices, setNotices] = useState(false);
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
        <ChoiceMenu<ThemePreference> label={t("Theme")} value={preference} onChange={setPreference}
          choices={[
            { value: "system", label: t("Use device setting"), secondary: t("Light or dark, as your device is set") },
            { value: "light", label: t("Light") },
            { value: "dark", label: t("Dark") },
          ]}
          trigger={(open, current) => <Row icon={<Contrast />} title={t("Theme")} subtitle={preference === "system" ? `${current.label} · ${t(resolved === "dark" ? "Dark" : "Light")}` : current.label} onClick={(e) => open(e.currentTarget)} />} />
        <LanguageMenu trigger={(open, current) => <Row icon={<Language />} title={t("Language")} subtitle={current} onClick={(e) => open(e.currentTarget)} />} />
      </List>
      <SectionLabel>{t("About")}</SectionLabel>
      <Row icon={<Info />} title={t("Version")} subtitle={<span dir="ltr">{__APP_VERSION__}</span>} />
      <Row icon={<License />} title={t("Open-source licence")} subtitle="Mozilla Public License 2.0" />
      <List disablePadding>
        <Row icon={<Description />} title={t("Terminology notices")} subtitle={terminologyNotices.map((n) => n.name).join(", ")} onClick={() => setNotices(true)} />
      </List>
      <TerminologyNotices open={notices} onClose={() => setNotices(false)} />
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

/** The code systems' own notices, in English (they are the owners' legal wording). */
function TerminologyNotices({ open, onClose }: { open: boolean; onClose: () => void }) {
  const theme = useTheme();
  const phone = !useMediaQuery(theme.breakpoints.up("md"));
  return (
    <Dialog open={open} onClose={onClose} fullScreen={phone} scroll="paper" aria-labelledby="notices-title"
      PaperProps={{ sx: { bgcolor: theme.roles.surfaceContainerHigh, backgroundImage: "none", borderRadius: phone ? 0 : 7, maxWidth: 640 } }}>
      <DialogTitle id="notices-title" variant="h3" component="h2" sx={{ px: 3, pt: 3 }}>{t("Terminology notices")}</DialogTitle>
      <DialogContent dividers sx={{ px: 3 }} lang="en" dir="ltr">
        <Stack spacing={2.5}>
          {terminologyNotices.map((n) => (
            <Box key={n.name}>
              <Typography variant="h5" component="h3">{n.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>{n.use}</Typography>
              <Typography variant="body2">{n.notice}</Typography>
              <Link href={n.link} target="_blank" rel="noopener" variant="body2">{n.link.replace(/^https:\/\//, "")}</Link>
            </Box>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="contained" color="secondary" startIcon={<Close />} onClick={onClose} sx={{ width: { xs: "100%", md: "auto" }, minHeight: { xs: 56, md: 40 } }}>{t("Close")}</Button>
      </DialogActions>
    </Dialog>
  );
}
