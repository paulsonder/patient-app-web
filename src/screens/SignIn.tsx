import { useState } from "react";
import { Alert, Box, Button, List, ListItemButton, Paper, Stack, TextField, InputAdornment, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import Favorite from "@mui/icons-material/Favorite";
import LocalHospital from "@mui/icons-material/LocalHospital";
import Search from "@mui/icons-material/Search";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { useNavigate } from "react-router-dom";
import { appName, providers } from "../config";
import { resumeSession, startLaunch } from "../fhir/source";
import { useSession } from "../session";
import { IconBubble, Note } from "../components/ui";

export default function SignIn() {
  const r = useTheme().roles;
  const [selected, setSelected] = useState(providers[0]?.id);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { setSource } = useSession();
  const navigate = useNavigate();
  const shown = providers.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()));

  async function go() {
    const p = providers.find((x) => x.id === selected);
    if (!p) return;
    setBusy(true);
    setError("");
    try {
      await startLaunch(p); // SMART providers redirect away here
      if (p.kind === "demo") {
        setSource(await resumeSession());
        navigate("/home");
      }
    } catch (e) {
      setError(`Couldn’t start sign-in with ${p.name}. ${(e as Error).message ?? ""}`);
      setBusy(false);
    }
  }

  return (
    <Box component="main" sx={{ maxWidth: 412, mx: "auto", px: 3, pt: { xs: 8, md: 12 }, pb: 8, display: "flex", flexDirection: "column", gap: 3 }}>
      <Box sx={{ width: 64, height: 64, borderRadius: 5, bgcolor: r.primaryContainer, color: r.onPrimaryContainer, display: "grid", placeItems: "center", "& svg": { fontSize: 32 } }} aria-hidden>
        <Favorite />
      </Box>
      <Stack spacing={1}>
        <Typography variant="h1">{appName}</Typography>
        <Typography color="text.secondary">See your appointments, results and records from your healthcare provider.</Typography>
      </Stack>
      <TextField
        placeholder="Search for your clinic or hospital"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment>, sx: { borderRadius: 7, height: 52, pl: 2, bgcolor: r.surfaceContainerHigh, "& fieldset": { border: "none" } } } }}
        inputProps={{ "aria-label": "Search for your clinic or hospital" }}
      />
      <Paper variant="outlined" sx={{ borderRadius: 4, overflow: "hidden", bgcolor: "transparent", borderColor: r.outlineVariant }}>
        <List disablePadding aria-label="Providers">
          {shown.map((p) => (
            <ListItemButton key={p.id} selected={p.id === selected} aria-pressed={p.id === selected} onClick={() => setSelected(p.id)} sx={{ gap: 2, px: 2, "&.Mui-selected": { bgcolor: r.secondaryContainer }, "&.Mui-selected:hover": { bgcolor: r.secondaryContainer } }}>
              <IconBubble icon={<LocalHospital />} tone="accent" />
              <Box sx={{ flex: 1 }}>
                <Typography>{p.name}</Typography>
                <Typography variant="body2" color="text.secondary">{p.description}</Typography>
              </Box>
              <ChevronRight sx={{ color: "text.secondary" }} />
            </ListItemButton>
          ))}
          {!shown.length && <Typography sx={{ p: 2 }} color="text.secondary">No providers match “{filter}”.</Typography>}
        </List>
      </Paper>
      <Note>You’ll sign in on your provider’s secure page. This app can only read your record — it can’t change it.</Note>
      {error && <Alert severity="error">{error}</Alert>}
      <Button variant="contained" size="large" onClick={go} disabled={!selected || busy} sx={{ minHeight: 56, fontSize: 16 }}>
        {busy ? "Opening sign-in…" : "Continue"}
      </Button>
    </Box>
  );
}
