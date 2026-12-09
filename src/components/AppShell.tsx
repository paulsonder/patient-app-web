import { Box, BottomNavigation, BottomNavigationAction, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import Home from "@mui/icons-material/Home";
import Favorite from "@mui/icons-material/Favorite";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Inbox from "@mui/icons-material/Inbox";
import { Link, Outlet, useLocation } from "react-router-dom";
import ScrollManager from "./ScrollManager";

const destinations = [
  { label: "Home", to: "/home", icon: <Home /> },
  { label: "History", to: "/health", icon: <Favorite /> },
  { label: "My care", to: "/care", icon: <CalendarMonth /> },
  { label: "Inbox", to: "/inbox", icon: <Inbox /> },
];

export default function AppShell() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up("md"));
  const { pathname } = useLocation();
  const current = destinations.findIndex((d) => pathname.startsWith(d.to));
  const r = theme.roles;

  if (wide) {
    return (
      <Box sx={{ display: "flex", minHeight: "100vh" }}>
        <Stack component="nav" aria-label="Main" alignItems="center" spacing={1.5} sx={{ width: 96, flexShrink: 0, bgcolor: r.surfaceContainer, pt: 3, position: "sticky", top: 0, height: "100vh" }}>
          <Box sx={{ width: 48, height: 48, borderRadius: 4, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, display: "grid", placeItems: "center", mb: 3 }} aria-hidden>
            <Favorite />
          </Box>
          {destinations.map((d, i) => (
            <Stack key={d.to} component={Link} to={d.to} alignItems="center" spacing={0.5} aria-current={i === current ? "page" : undefined} sx={{ textDecoration: "none", color: i === current ? r.onSurface : r.onSurfaceVariant, pb: 1 }}>
              <Box sx={{ width: 56, height: 32, borderRadius: 4, display: "grid", placeItems: "center", bgcolor: i === current ? r.secondaryContainer : "transparent", color: i === current ? r.onSecondaryContainer : "inherit" }}>{d.icon}</Box>
              <Typography variant="overline">{d.label}</Typography>
            </Stack>
          ))}
        </Stack>
        <Box sx={{ flex: 1, px: 6, minWidth: 0 }}>
          <><ScrollManager /><Outlet /></>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ pb: "96px" }}>
      <><ScrollManager /><Outlet /></>
      <BottomNavigation component="nav" aria-label="Main" value={current} showLabels sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 10 }}>
        {destinations.map((d) => (
          <BottomNavigationAction
            key={d.to}
            component={Link}
            to={d.to}
            label={d.label}
            icon={d.icon}
            sx={{
              "&.Mui-selected": { color: r.onSurface },
              "& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected": { fontSize: 12, fontWeight: 500, mt: 0.5 },
              "&.Mui-selected .MuiSvgIcon-root": { bgcolor: r.secondaryContainer, color: r.onSecondaryContainer, borderRadius: 4, width: 64, px: 2.5, py: 0.5, boxSizing: "content-box" },
            }}
          />
        ))}
      </BottomNavigation>
    </Box>
  );
}
