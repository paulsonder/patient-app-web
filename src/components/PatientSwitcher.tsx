import { useState } from "react";
import { CheckCircle, ChevronRight, ExpandMore, Settings } from "./icons";
import { Avatar, Box, ButtonBase, Dialog, Divider, Drawer, List, ListItemButton, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useLocation, useNavigate } from "react-router-dom";
import { usePatients, useSession, useSource } from "../session";
import { initials } from "../fhir/mappers";
import { Note } from "./ui";
import { t } from "../i18n";

/** Avatar colours by position in the list: you, then each person you can view. */
export function useAvatarColours() {
  const r = useTheme().roles;
  return [
    [r.primaryContainer, r.onPrimaryContainer],
    [r.tertiaryContainer, r.onTertiaryContainer],
    [r.secondaryContainer, r.onSecondaryContainer],
  ] as const;
}

export function PersonAvatar({ name, index, size = 40 }: { name: string; index: number; size?: number }) {
  const colours = useAvatarColours();
  const [bg, fg] = colours[index % colours.length]!;
  return <Avatar sx={{ bgcolor: bg, color: fg, width: size, height: size, fontSize: size * 0.4, fontWeight: 500 }}>{initials(name)}</Avatar>;
}

function SheetContent({ onDone }: { onDone: () => void }) {
  const r = useTheme().roles;
  const source = useSource();
  const { switchPatient } = useSession();
  const patients = usePatients();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function choose(id: string) {
    switchPatient(id);
    onDone();
    // Detail pages belong to the previous person; go back to the list.
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length > 2) navigate(`/${parts.slice(0, 2).join("/")}`, { replace: true });
  }

  return (
    <Box sx={{ pb: 3 }}>
      <Typography variant="h3" component="h2" sx={{ px: 3, pt: 1, pb: 2 }}>{t("Whose record?")}</Typography>
      <List disablePadding aria-label={t("People you can see")}>
        {patients.isPending && <Box sx={{ px: 3 }}><Skeleton height={56} /><Skeleton height={56} /></Box>}
        {patients.data?.map((p, i) => {
          const selected = p.id === source.patientId;
          return (
            <ListItemButton key={p.id} selected={selected} aria-current={selected ? "true" : undefined} onClick={() => choose(p.id)}
              sx={{ gap: 2, px: 3, py: 1.5, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: r.secondaryContainer } }}>
              <PersonAvatar name={p.name} index={i} />
              <Box sx={{ flex: 1 }}>
                <Typography>{p.name}</Typography>
                <Typography variant="body2" color="text.secondary">{p.relation}</Typography>
              </Box>
              {selected && <CheckCircle sx={{ color: r.primary }} />}
            </ListItemButton>
          );
        })}
      </List>
      <Divider sx={{ mx: 3, my: 1, borderColor: r.outlineVariant }} />
      <ListItemButton onClick={() => { onDone(); navigate("/settings"); }} sx={{ gap: 2, px: 3, py: 1.5 }}>
        <Settings sx={{ color: "text.secondary" }} />
        <Typography sx={{ flex: 1 }}>{t("Settings")}</Typography>
        <ChevronRight sx={{ color: "text.secondary" }} />
      </ListItemButton>
      <Box sx={{ px: 3, pt: 1.5 }}>
        <Note>{t("Who you can see is set by your provider. Ask them to add or remove someone.")}</Note>
      </Box>
    </Box>
  );
}

export default function PatientSwitcher({ name, detailed }: { name: string; detailed?: boolean }) {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const r = theme.roles;
  const wide = useMediaQuery(theme.breakpoints.up("md"));
  const source = useSource();
  const patients = usePatients();
  const index = Math.max(0, patients.data?.findIndex((p) => p.id === source.patientId) ?? 0);
  const current = patients.data?.[index];

  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-label={t("Viewing {name}. Switch person", { name })} aria-haspopup="dialog"
        sx={{ borderRadius: 7, bgcolor: r.surfaceContainerHigh, p: 0.5, pr: detailed ? 1.5 : 1, gap: 1, transition: "background-color 150ms", "&:hover": { bgcolor: r.surfaceContainerHighest } }}>
        <PersonAvatar name={name} index={index} />
        {detailed && (
          <Box sx={{ textAlign: "left" }}>
            <Typography variant="subtitle2" component="span" sx={{ display: "block" }}>{name}</Typography>
            <Typography variant="caption" color="text.secondary">{current && !current.isSelf ? current.relation : t("Switch person")}</Typography>
          </Box>
        )}
        <ExpandMore />
      </ButtonBase>
      {wide ? (
        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 7, bgcolor: r.surfaceContainerLow, pt: 2 } }}>
          <SheetContent onDone={() => setOpen(false)} />
        </Dialog>
      ) : (
        <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)} PaperProps={{ sx: { borderTopLeftRadius: 28, borderTopRightRadius: 28, bgcolor: r.surfaceContainerLow } }}>
          <Stack alignItems="center" sx={{ pt: 1.5, pb: 1 }} aria-hidden>
            <Box sx={{ width: 32, height: 4, borderRadius: 2, bgcolor: r.onSurfaceVariant, opacity: 0.4 }} />
          </Stack>
          <SheetContent onDone={() => setOpen(false)} />
        </Drawer>
      )}
    </>
  );
}

export function useViewingSelf() {
  const source = useSource();
  const patients = usePatients();
  const me = patients.data?.find((p) => p.isSelf);
  return !me || me.id === source.patientId;
}

/** Position of a person in the list (for their avatar colour); 0 while loading or for unknown ids. */
export function usePersonIndex(id: string) {
  const patients = usePatients();
  return Math.max(0, patients.data?.findIndex((p) => p.id === id) ?? 0);
}
