import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Box, CircularProgress, Stack, Typography } from "@mui/material";
import { useSession } from "./session";
import { resumeSession } from "./fhir/source";
import AppShell from "./components/AppShell";
import SignIn from "./screens/SignIn";
import MyHealth from "./screens/MyHealth";
import { Allergies, Conditions, Documents, Imaging, Immunizations, MedicationDetail, Medications } from "./screens/Records";
import { Results, ResultDetail } from "./screens/Results";
import Care from "./screens/Care";
import Inbox from "./screens/Inbox";
import Settings from "./screens/Settings";
import { t } from "./i18n";
import SharedSummary from "./screens/SharedSummary";
import SharedVaccinations from "./screens/SharedVaccinations";
import Wallet from "./screens/Wallet";

function Busy({ label }: { label: string }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ minHeight: "100vh" }}>
      <CircularProgress />
      <Typography color="text.secondary">{label}</Typography>
    </Stack>
  );
}

function Callback() {
  const { setSource } = useSession();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    resumeSession().then((s) => {
      if (s) {
        setSource(s);
        navigate("/care", { replace: true });
      } else setFailed(true);
    });
  }, [navigate, setSource]);
  if (failed)
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography variant="h3" component="h1" gutterBottom>{t("Sign-in didn’t finish")}</Typography>
        <Typography color="text.secondary">{t("Go back and choose your provider again.")}</Typography>
        <Box sx={{ mt: 2 }}><a href="/">{t("Back to start")}</a></Box>
      </Box>
    );
  return <Busy label={t("Finishing sign-in…")} />;
}

export default function App() {
  const { source, booting } = useSession();
  if (booting && !/^\/(ips|vaccinations)\b/.test(window.location.pathname)) return <Busy label={t("Loading…")} />;
  return (
    <Routes>
      <Route path="/callback" element={<Callback />} />
      {/* Opened by a healthcare provider from a patient's QR code; need no sign-in. */}
      <Route path="/ips" element={<SharedSummary />} />
      <Route path="/vaccinations" element={<SharedVaccinations />} />
      <Route path="/" element={source ? <Navigate to="/care" replace /> : <SignIn />} />
      <Route element={source ? <AppShell /> : <Navigate to="/" replace />}>
        <Route path="/home" element={<Navigate to="/care" replace />} />
        <Route path="/health" element={<MyHealth />} />
        <Route path="/health/allergies" element={<Allergies />} />
        <Route path="/health/conditions" element={<Conditions />} />
        <Route path="/health/medications" element={<Medications />} />
        <Route path="/health/medications/:id" element={<MedicationDetail />} />
        <Route path="/health/immunizations" element={<Immunizations />} />
        <Route path="/health/results" element={<Results />} />
        <Route path="/health/results/:code" element={<ResultDetail />} />
        <Route path="/health/imaging" element={<Imaging />} />
        <Route path="/health/documents" element={<Documents />} />
        <Route path="/care" element={<Care />} />
        <Route path="/care/:tab" element={<Care />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
