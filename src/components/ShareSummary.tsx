import { useEffect, useMemo, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, FormControlLabel, FormGroup, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { alpha, useTheme, type Theme } from "@mui/material/styles";
import { Close, OpenInNew, QrCode } from "./icons";
import { bidi, Note } from "./ui";
import { useSource } from "../session";
import { buildSummary, encodeSummary, summaryUrl } from "../ips/summary";
import { buildVaxRecord, encodeVaxRecord, loadVaccinations, vaxUrl } from "../ips/vaccinations";
import { t, tn } from "../i18n";

// Links much longer than this make a QR code too dense to scan reliably from a screen.
const MAX_URL = 1800;

/** A QR code for a link: always dark on white with a quiet zone, so scanners read it in either theme. */
const qrSvg = (url: string) => QRCode.toString(url, { type: "svg", errorCorrectionLevel: "L", margin: 4, color: { dark: "#000000", light: "#ffffff" } });

async function makeSummaryCode(source: ReturnType<typeof useSource>): Promise<Code> {
  // Drop older results first if the summary is too big for a readable code.
  for (const maxResults of [8, 4, 0]) {
    const url = summaryUrl(await encodeSummary(await buildSummary(source, maxResults)));
    if (url.length <= MAX_URL || maxResults === 0) return { url, svg: await qrSvg(url), trimmed: maxResults < 8 };
  }
  throw new Error("unreachable");
}

interface Code { url: string; svg: string; trimmed?: boolean }

/** "Share or download your summary" buttons: large and full width on phones (M3 large button, 56px), normal from tablet up. */
export const recordButtonSx = {
  width: { xs: "100%", md: "auto" },
  minHeight: { xs: 56, md: 40 },
  fontSize: { xs: 16, md: 14 },
  px: { xs: 2, md: 2 },
  lineHeight: "20px",
  "& .MuiButton-startIcon > svg": { fontSize: { xs: 24, md: 20 } },
};

const outlinedSx = (r: Theme["roles"]) => ({ borderColor: r.outline, color: r.primary, "&:hover": { borderColor: r.outline, bgcolor: alpha(r.primary, 0.08) } });

/**
 * "Share summary with provider": a QR code a healthcare provider can scan, in a bottom sheet on
 * phones and tablets and a dialog on desktop.
 * `outlined` (M3 outlined button) for places where a tonal button would blend into a tonal card
 * next to it, such as under the Next appointment card on My care.
 */
export function ShareSummaryButton({ variant = "tonal" }: { variant?: "tonal" | "outlined" }) {
  const [open, setOpen] = useState(false);
  const r = useTheme().roles;
  const source = useSource();
  const [code, setCode] = useState<Code | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    setCode(null);
    setFailed(false);
    makeSummaryCode(source).then((c) => live && setCode(c), () => live && setFailed(true));
    return () => { live = false; };
  }, [open, source]);

  return (
    <>
      <Button variant={variant === "outlined" ? "outlined" : "contained"} color="secondary" startIcon={<QrCode />} onClick={() => setOpen(true)} aria-haspopup="dialog"
        sx={{ ...recordButtonSx, ...(variant === "outlined" && outlinedSx(r)) }}>
        {t("Share summary with provider")}
      </Button>
      <QrSheet open={open} onClose={() => setOpen(false)} title={t("Share your patient summary")} qrLabel={t("QR code for your patient summary")} code={code} failed={failed}>
        <Typography>{t("Show this code to your healthcare provider. When they scan it, they’ll see your International Patient Summary in their browser: allergies, conditions, medicines, immunizations and recent results.")}</Typography>
        {code?.trimmed && <Note>{t("Some older results were left out so the code stays easy to scan.")}</Note>}
        <Note>{t("The summary is held in the code itself, so nothing is uploaded or stored online. Anyone who scans it can read it, so only show it to people you trust.")}</Note>
      </QrSheet>
    </>
  );
}

/**
 * "Share vaccination history": like the patient summary, but only the vaccines the person picks.
 * It's an unsigned copy for clinics and health workers, so it says plainly that it isn't an official
 * vaccination certificate (see src/ips/vaccinations.ts).
 */
export function ShareVaccinationsButton() {
  const [open, setOpen] = useState(false);
  const source = useSource();
  const [data, setData] = useState<Awaited<ReturnType<typeof loadVaccinations>> | null>(null);
  const [left, setLeft] = useState<Set<string>>(new Set()); // vaccines the person has left out
  const [code, setCode] = useState<Code | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    setData(null);
    setLeft(new Set());
    setFailed(false);
    loadVaccinations(source).then((d) => live && setData(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [open, source]);

  // Vaccines with their number of doses, in the order first given.
  const vaccines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of data?.entries ?? []) counts.set(e[0], (counts.get(e[0]) ?? 0) + 1);
    return [...counts];
  }, [data]);
  const chosen = useMemo(() => (data?.entries ?? []).filter((e) => !left.has(e[0])), [data, left]);
  const [tooBig, setTooBig] = useState(false);

  useEffect(() => {
    if (!data) return;
    let live = true;
    setCode(null);
    setTooBig(false);
    if (!chosen.length) return;
    encodeVaxRecord(buildVaxRecord(source.provider.name, data.patient, chosen))
      .then(async (d) => {
        const url = vaxUrl(d);
        if (url.length > MAX_URL) { if (live) setTooBig(true); return null; }
        return { url, svg: await qrSvg(url) };
      })
      .then((c) => live && setCode(c), () => live && setFailed(true));
    return () => { live = false; };
  }, [data, chosen, source]);

  const toggle = (name: string) => setLeft((s) => { const n = new Set(s); if (n.has(name)) n.delete(name); else n.add(name); return n; });
  const waiting = !data || (chosen.length > 0 && !code && !tooBig);

  return (
    <>
      <Button variant="contained" color="secondary" startIcon={<QrCode />} onClick={() => setOpen(true)} aria-haspopup="dialog" sx={recordButtonSx}>
        {t("Share vaccination history")}
      </Button>
      <QrSheet open={open} onClose={() => setOpen(false)} title={t("Share vaccination history")} qrLabel={t("QR code for your vaccination history")}
        code={code} failed={failed} empty={!waiting && !code}>
        <Typography>{t("Show this code to a clinic or health worker. When they scan it, they’ll see the vaccines you choose below in their browser.")}</Typography>
        {data && !chosen.length && <Alert severity="info">{t("Choose at least one vaccine to share.")}</Alert>}
        {tooBig && <Alert severity="warning">{t("Too many vaccines for one code. Choose fewer.")}</Alert>}
        {vaccines.length > 0 && (
          <Box component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
            <Typography component="legend" variant="h5" sx={{ mb: 0.5 }}>{t("Vaccines to include")}</Typography>
            <FormGroup>
              {vaccines.map(([name, n]) => (
                <FormControlLabel key={name} control={<Checkbox checked={!left.has(name)} onChange={() => toggle(name)} />}
                  label={<><Box component="span" {...bidi(name)}>{name}</Box><Typography component="span" variant="body2" color="text.secondary"> · {tn(n, "{n} dose", "{n} doses")}</Typography></>}
                  sx={{ minHeight: 48, mr: 0 }} />
              ))}
            </FormGroup>
          </Box>
        )}
        <Note>{t("This is a copy of what {provider} shared with you, not an official vaccination certificate. Where proof of vaccination is required, such as yellow fever at some borders, show the certificate from your vaccination centre.", { provider: source.provider.name })}</Note>
        <Note>{t("The summary is held in the code itself, so nothing is uploaded or stored online. Anyone who scans it can read it, so only show it to people you trust.")}</Note>
      </QrSheet>
    </>
  );
}

/** The QR code sheet: bottom sheet on phones and tablets, dialog on desktop. `children` explain it. */
function QrSheet({ open, onClose, title, qrLabel, code, failed, empty = false, children }: {
  open: boolean; onClose: () => void; title: string; qrLabel: string; code: Code | null; failed: boolean; empty?: boolean; children: ReactNode;
}) {
  const r = useTheme().roles;
  const desktop = useMediaQuery(useTheme().breakpoints.up("md"));

  const qr = (
    <Box sx={{ alignSelf: "center", width: desktop ? 280 : "min(320px, 80vw)", aspectRatio: "1", flexShrink: 0, bgcolor: "#ffffff", borderRadius: 4, opacity: empty ? 0.3 : 1, "& svg": { display: "block", width: "100%", height: "100%" } }}
      role="img" aria-label={qrLabel} aria-hidden={empty || undefined}>
      {code ? <Box dangerouslySetInnerHTML={{ __html: code.svg }} sx={{ width: "100%", height: "100%" }} /> : !failed && !empty && <Skeleton variant="rectangular" width="100%" height="100%" aria-label={t("Preparing your summary…")} />}
    </Box>
  );
  const body = (
    <>
      {failed && <Alert severity="error">{t("We couldn’t create the code. Try again.")}</Alert>}
      {children}
    </>
  );
  const close = <Button variant="contained" color="secondary" startIcon={<Close />} onClick={onClose} sx={recordButtonSx}>{t("Close")}</Button>;
  const link = code && <Button startIcon={<OpenInNew />} href={code.url} target="_blank" rel="noopener" sx={{ minHeight: 40 }}>{t("Open summary page")}</Button>;

  // Desktop: an M3 basic dialog, actions at the end (link, then Close).
  if (desktop) {
    return (
      <Dialog open={open} onClose={onClose} scroll="body" aria-labelledby="share-title"
        PaperProps={{ sx: { borderRadius: 7, bgcolor: r.surfaceContainerHigh, backgroundImage: "none", width: 560, maxWidth: "calc(100% - 48px)" } }}>
        <DialogTitle id="share-title" variant="h3" component="h2" sx={{ px: 3, pt: 3, pb: 2 }}>{title}</DialogTitle>
        <DialogContent sx={{ px: 3 }}>
          <Stack spacing={2}>{qr}{body}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>{link}{close}</DialogActions>
      </Dialog>
    );
  }

  return (
    <Drawer anchor="bottom" open={open} onClose={onClose}
      PaperProps={{ role: "dialog", "aria-labelledby": "share-title", sx: { borderTopLeftRadius: 28, borderTopRightRadius: 28, bgcolor: r.surfaceContainerLow, maxWidth: 560, mx: "auto", maxHeight: "92dvh" } }}>
      <Stack alignItems="center" sx={{ pt: 1.5, pb: 1 }} aria-hidden>
        <Box sx={{ width: 32, height: 4, borderRadius: 2, bgcolor: r.onSurfaceVariant, opacity: 0.4 }} />
      </Stack>
      <Stack spacing={2} sx={{ px: 3, pb: 3 }}>
        <Typography id="share-title" variant="h3" component="h2">{title}</Typography>
        {qr}
        {body}
        {/* Close first, large and full width on phones, with the link below. */}
        <Stack spacing={1}>
          {close}
          {link}
        </Stack>
      </Stack>
    </Drawer>
  );
}
