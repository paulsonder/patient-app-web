import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { Close, OpenInNew, QrCode } from "./icons";
import { Note } from "./ui";
import { useSource } from "../session";
import { buildSummary, encodeSummary, summaryUrl } from "../ips/summary";
import { t } from "../i18n";

// Links much longer than this make a QR code too dense to scan reliably from a screen.
const MAX_URL = 1800;

async function makeCode(source: ReturnType<typeof useSource>) {
  // Drop older results first if the summary is too big for a readable code.
  for (const maxResults of [8, 4, 0]) {
    const url = summaryUrl(await encodeSummary(await buildSummary(source, maxResults)));
    if (url.length <= MAX_URL || maxResults === 0) {
      const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "L", margin: 4, color: { dark: "#000000", light: "#ffffff" } });
      return { url, svg, trimmed: maxResults < 8 };
    }
  }
  throw new Error("unreachable");
}

/** "Share or download your summary" buttons: large and full width on phones (M3 large button, 56px), normal from tablet up. */
export const recordButtonSx = {
  width: { xs: "100%", md: "auto" },
  minHeight: { xs: 56, md: 40 },
  fontSize: { xs: 16, md: 14 },
  px: { xs: 2, md: 2 },
  lineHeight: "20px",
  "& .MuiButton-startIcon > svg": { fontSize: { xs: 24, md: 20 } },
};

/**
 * "Share summary with provider": a QR code a healthcare provider can scan, in a bottom sheet on
 * phones and tablets and a dialog on desktop.
 * `outlined` (M3 outlined button) for places where a tonal button would blend into a tonal card
 * next to it, such as under the Next appointment card on My care.
 */
export function ShareSummaryButton({ variant = "tonal" }: { variant?: "tonal" | "outlined" }) {
  const [open, setOpen] = useState(false);
  const r = useTheme().roles;
  const outlined = { borderColor: r.outline, color: r.primary, "&:hover": { borderColor: r.outline, bgcolor: alpha(r.primary, 0.08) } };
  return (
    <>
      <Button variant={variant === "outlined" ? "outlined" : "contained"} color="secondary" startIcon={<QrCode />} onClick={() => setOpen(true)} aria-haspopup="dialog"
        sx={{ ...recordButtonSx, ...(variant === "outlined" && outlined) }}>
        {t("Share summary with provider")}
      </Button>
      <ShareSummarySheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ShareSummarySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const r = useTheme().roles;
  const source = useSource();
  const [code, setCode] = useState<{ url: string; svg: string; trimmed: boolean } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    setCode(null);
    setFailed(false);
    makeCode(source).then((c) => live && setCode(c), () => live && setFailed(true));
    return () => { live = false; };
  }, [open, source]);

  const desktop = useMediaQuery(useTheme().breakpoints.up("md"));

  const qr = (
    // Always dark on white, with a quiet zone, so scanners can read it in either theme.
    <Box sx={{ alignSelf: "center", width: desktop ? 280 : "min(320px, 80vw)", aspectRatio: "1", flexShrink: 0, bgcolor: "#ffffff", borderRadius: 4, "& svg": { display: "block", width: "100%", height: "100%" } }}
      role="img" aria-label={t("QR code for your patient summary")}>
      {code ? <Box dangerouslySetInnerHTML={{ __html: code.svg }} sx={{ width: "100%", height: "100%" }} /> : !failed && <Skeleton variant="rectangular" width="100%" height="100%" aria-label={t("Preparing your summary…")} />}
    </Box>
  );
  const body = (
    <>
      {failed && <Alert severity="error">{t("We couldn’t create the code. Try again.")}</Alert>}
      <Typography>{t("Show this code to your healthcare provider. When they scan it, they’ll see your International Patient Summary in their browser: allergies, conditions, medicines, immunizations and recent results.")}</Typography>
      {code?.trimmed && <Note>{t("Some older results were left out so the code stays easy to scan.")}</Note>}
      <Note>{t("The summary is held in the code itself, so nothing is uploaded or stored online. Anyone who scans it can read it, so only show it to people you trust.")}</Note>
    </>
  );
  const close = <Button variant="contained" color="secondary" startIcon={<Close />} onClick={onClose} sx={recordButtonSx}>{t("Close")}</Button>;
  const link = code && <Button startIcon={<OpenInNew />} href={code.url} target="_blank" rel="noopener" sx={{ minHeight: 40 }}>{t("Open summary page")}</Button>;

  // Desktop: an M3 basic dialog, actions at the end (link, then Close).
  if (desktop) {
    return (
      <Dialog open={open} onClose={onClose} scroll="body" aria-labelledby="share-title"
        PaperProps={{ sx: { borderRadius: 7, bgcolor: r.surfaceContainerHigh, backgroundImage: "none", width: 560, maxWidth: "calc(100% - 48px)" } }}>
        <DialogTitle id="share-title" variant="h3" component="h2" sx={{ px: 3, pt: 3, pb: 2 }}>{t("Share your patient summary")}</DialogTitle>
        <DialogContent sx={{ px: 3 }}>
          <Stack spacing={2}>{qr}{body}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>{link}{close}</DialogActions>
      </Dialog>
    );
  }

  return (
    <Drawer anchor="bottom" open={open} onClose={onClose}
      PaperProps={{ role: "dialog", "aria-labelledby": "share-title", sx: { borderTopLeftRadius: 28, borderTopRightRadius: 28, bgcolor: r.surfaceContainerLow, maxWidth: 560, mx: "auto" } }}>
      <Stack alignItems="center" sx={{ pt: 1.5, pb: 1 }} aria-hidden>
        <Box sx={{ width: 32, height: 4, borderRadius: 2, bgcolor: r.onSurfaceVariant, opacity: 0.4 }} />
      </Stack>
      <Stack spacing={2} sx={{ px: 3, pb: 3 }}>
        <Typography id="share-title" variant="h3" component="h2">{t("Share your patient summary")}</Typography>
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
