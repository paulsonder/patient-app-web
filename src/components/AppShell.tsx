import { Box, BottomNavigation, BottomNavigationAction, Stack, Typography, useMediaQuery } from "@mui/material";
import { Favorite } from "./icons";
import { useTheme } from "@mui/material/styles";
import { Inbox as InboxIcon, MedicalHistory as MedicalHistoryIcon, MyCare as MyCareIcon, Wallet as WalletIcon } from "./icons";
import { Link, Outlet, useLocation } from "react-router-dom";
import ScrollManager from "./ScrollManager";
import { appName } from "../config";
import { t } from "../i18n";

const getDestinations = () => [
  { label: t("My care"), to: "/care", icon: <MyCareIcon /> },
  { label: t("Medical history"), to: "/health", icon: <MedicalHistoryIcon /> },
  { label: t("Wallet"), to: "/wallet", icon: <WalletIcon /> },
  { label: t("Inbox"), to: "/inbox", icon: <InboxIcon /> },
];

export default function AppShell() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up("md"));
  // Expanded rail from 1200px; the compact 96px rail between 900 and 1200px.
  const expanded = useMediaQuery(theme.breakpoints.up("lg"));
  const { pathname } = useLocation();
  const destinations = getDestinations();
  const current = destinations.findIndex((d) => pathname.startsWith(d.to));
  const r = theme.roles;

  if (wide) {
    const sel = (i: number) => i === current;
    return (
      <Box sx={{ display: "flex", minHeight: "100vh" }}>
        {expanded ? (
          // M3 expanded navigation rail: icon + label side by side, full-width active indicator.
          <Box component="nav" aria-label={t("Main")} sx={{ width: 256, flexShrink: 0, bgcolor: r.surfaceContainer, px: 1.5, pt: 3, position: "sticky", top: 0, height: "100vh", display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 1, pb: 3 }}>
              <Box sx={{ width: 48, height: 48, borderRadius: 4, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, display: "grid", placeItems: "center", flexShrink: 0 }} aria-hidden>
                <Favorite />
              </Box>
              <Typography variant="h4" component="span" noWrap>{appName()}</Typography>
            </Stack>
            {destinations.map((d, i) => (
              <Stack key={d.to} component={Link} to={d.to} direction="row" alignItems="center" spacing={1.5} aria-current={sel(i) ? "page" : undefined}
                sx={{ height: 56, px: 2, borderRadius: 7, textDecoration: "none", typography: "subtitle2", color: sel(i) ? r.onSecondaryContainer : r.onSurfaceVariant, bgcolor: sel(i) ? r.secondaryContainer : "transparent", transition: "background-color 150ms", "&:hover": { bgcolor: sel(i) ? r.secondaryContainer : r.surfaceContainerHigh } }}>
                {d.icon}
                <span>{d.label}</span>
              </Stack>
            ))}
          </Box>
        ) : (
          <Stack component="nav" aria-label={t("Main")} alignItems="center" spacing={1.5} sx={{ width: 96, flexShrink: 0, bgcolor: r.surfaceContainer, pt: 3, position: "sticky", top: 0, height: "100vh" }}>
            <Box sx={{ width: 48, height: 48, borderRadius: 4, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, display: "grid", placeItems: "center", mb: 3 }} aria-hidden>
              <Favorite />
            </Box>
            {destinations.map((d, i) => (
              <Stack key={d.to} component={Link} to={d.to} alignItems="center" spacing={0.5} aria-current={sel(i) ? "page" : undefined} sx={{ textDecoration: "none", color: sel(i) ? r.onSurface : r.onSurfaceVariant, pb: 1 }}>
                <Box sx={{ width: 56, height: 32, borderRadius: 4, display: "grid", placeItems: "center", bgcolor: sel(i) ? r.secondaryContainer : "transparent", color: sel(i) ? r.onSecondaryContainer : "inherit" }}>{d.icon}</Box>
                <Typography variant="overline">{d.label}</Typography>
              </Stack>
            ))}
          </Stack>
        )}
        <Box sx={{ flex: 1, px: 6, minWidth: 0 }}>
          <><ScrollManager /><Outlet /></>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ pb: "96px" }}>
      <><ScrollManager /><Outlet /></>
      <BottomNavigation component="nav" aria-label={t("Main")} value={current} showLabels sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 10, height: 80, alignItems: "stretch" }}>
        {destinations.map((d) => (
          <BottomNavigationAction
            key={d.to}
            component={Link}
            to={d.to}
            label={d.label}
            icon={d.icon}
            sx={{
              // Icons stay on one line even when a translated label wraps onto two.
              justifyContent: "flex-start", pt: "12px", px: 0.5, minWidth: 0,
              "& .MuiBottomNavigationAction-label": { lineHeight: "16px", textAlign: "center" },
              "&.Mui-selected": { color: r.onSurface },
              "& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected": { fontSize: 12, fontWeight: 500, mt: 0.5 },
              // Every icon sits in the same 64×32 indicator box, so labels line up; only the selected one is filled.
              "& .MuiSvgIcon-root": { borderRadius: 4, width: 24, px: 2.5, py: 0.5, boxSizing: "content-box" },
              "&.Mui-selected .MuiSvgIcon-root": { bgcolor: r.secondaryContainer, color: r.onSecondaryContainer },
            }}
          />
        ))}
      </BottomNavigation>
    </Box>
  );
}
