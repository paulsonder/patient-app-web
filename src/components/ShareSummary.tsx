import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Alert, Box, Button, ButtonBase, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormGroup, IconButton, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { alpha, useTheme, type Theme } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import { Close, LightMode, OpenInNew, QrCode } from "./icons";
import { bidi, Note } from "./ui";
import { PersonAvatar, usePersonIndex } from "./PatientSwitcher";
import { useSource } from "../session";
import type { DataSource } from "../fhir/source";
import { formatDate, patientName } from "../fhir/mappers";
import { buildSummary, encodeSummary, summaryUrl } from "../ips/summary";
import { buildVaxRecord, encodeVaxRecord, loadVaccinations, vaxUrl } from "../ips/vaccinations";
import { t, tn } from "../i18n";

// Links much longer than this make a QR code too dense to scan reliably from a screen.
const MAX_URL = 1800;

/** A QR code for a link: always dark on white with a quiet zone, so scanners read it in either theme. */
const qrSvg = (url: string) => QRCode.toString(url, { type: "svg", errorCorrectionLevel: "L", margin: 4, color: { dark: "#000000", light: "#ffffff" } });

interface Code { url: string; svg: string; trimmed?: boolean }

async function makeSummaryCode(source: DataSource): Promise<Code> {
  // Drop older results first if the summary is too big for a readable code.
  for (const maxResults of [8, 4, 0]) {
    const url = summaryUrl(await encodeSummary(await buildSummary(source, maxResults)));
    if (url.length <= MAX_URL || maxResults === 0) return { url, svg: await qrSvg(url), trimmed: maxResults < 8 };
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

const outlinedSx = (r: Theme["roles"]) => ({ borderColor: r.outline, color: r.primary, "&:hover": { borderColor: r.outline, bgcolor: alpha(r.primary, 0.08) } });

/** One card that can be shown as a code: whose it is (a source for that person) and what it holds. */
export interface CodeCard { kind: "summary" | "vaccinations"; source: DataSource }

/** Card colours: summary on primary container, vaccinations on tertiary container (as in the Wallet). */
export function cardColours(r: Theme["roles"], kind: CodeCard["kind"]) {
  return kind === "summary" ? [r.primaryContainer, r.onPrimaryContainer] as const : [r.tertiaryContainer, r.onTertiaryContainer] as const;
}
export const cardTitle = (kind: CodeCard["kind"]) => (kind === "summary" ? t("Patient summary") : t("Vaccination history"));

/**
 * "Share summary with provider". Opens the code view for the person being viewed.
 * `outlined` (M3 outlined button) for places where a tonal button would blend into a tonal card
 * next to it, such as under the Next appointment card on My care.
 */
export function ShareSummaryButton({ variant = "tonal" }: { variant?: "tonal" | "outlined" }) {
  const [open, setOpen] = useState(false);
  const r = useTheme().roles;
  const source = useSource();
  return (
    <>
      <Button variant={variant === "outlined" ? "outlined" : "contained"} color="secondary" startIcon={<QrCode />} onClick={() => setOpen(true)} aria-haspopup="dialog"
        sx={{ ...recordButtonSx, ...(variant === "outlined" && outlinedSx(r)) }}>
        {t("Share summary with provider")}
      </Button>
      <CodeViewer open={open} onClose={() => setOpen(false)} cards={[{ kind: "summary", source }]} />
    </>
  );
}

/** "Share vaccination history": the code view for the person being viewed, with vaccines to choose. */
export function ShareVaccinationsButton() {
  const [open, setOpen] = useState(false);
  const source = useSource();
  return (
    <>
      <Button variant="contained" color="secondary" startIcon={<QrCode />} onClick={() => setOpen(true)} aria-haspopup="dialog" sx={recordButtonSx}>
        {t("Share vaccination history")}
      </Button>
      <CodeViewer open={open} onClose={() => setOpen(false)} cards={[{ kind: "vaccinations", source }]} />
    </>
  );
}

/** Keep the screen on while a code is showing, where the browser allows it (Screen Wake Lock API). */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    type Lock = { release(): Promise<void> };
    const api = (navigator as Navigator & { wakeLock?: { request(type: "screen"): Promise<Lock> } }).wakeLock;
    let lock: Lock | undefined;
    let done = false;
    api?.request("screen").then((l) => { if (done) void l.release(); else lock = l; }).catch(() => {});
    return () => {
      done = true;
      lock?.release().catch(() => {});
    };
  }, [on]);
}

/**
 * The code view. Phones: full screen, with a brightness hint, and swiping (or the dots) moves
 * between a person's cards. Desktop: a dialog; arrow keys move between cards. The screen is kept on
 * while it's open.
 */
export function CodeViewer({ open, onClose, cards, start = 0 }: { open: boolean; onClose: () => void; cards: CodeCard[]; start?: number }) {
  const theme = useTheme();
  const r = theme.roles;
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const [i, setI] = useState(start);
  const [left, setLeft] = useState<Record<string, Set<string>>>({}); // vaccines left out, per card
  const touchX = useRef<number | null>(null);
  useEffect(() => { if (open) setI(start); }, [open, start]);
  useWakeLock(open);

  const n = cards.length;
  const card = cards[Math.min(i, n - 1)];
  if (!card) return null;
  const key = `${card.source.patientId}:${card.kind}`;
  // In right-to-left languages the next card is to the left.
  const step = (d: number) => setI((x) => Math.min(n - 1, Math.max(0, x + (theme.direction === "rtl" ? -d : d))));
  const counter = n > 1 ? t("{n} of {m}", { n: Math.min(i, n - 1) + 1, m: n }) : "";

  const content = (
    <Box
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        const x0 = touchX.current; const x1 = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (x0 != null && x1 != null && Math.abs(x1 - x0) > 50) step(x1 < x0 ? 1 : -1);
      }}>
      <CardBody key={key} card={card} desktop={desktop} onClose={onClose} left={left[key] ?? NONE} setLeft={(s) => setLeft((m) => ({ ...m, [key]: s }))}
        dots={n > 1 ? (
          <Stack direction="row" justifyContent="center" sx={{ mt: -1 }} role="group" aria-label={cardTitle(card.kind)}>
          {cards.map((c, j) => (
            <ButtonBase key={j} onClick={() => setI(j)} aria-label={`${cardTitle(c.kind)} · ${t("{n} of {m}", { n: j + 1, m: n })}`} aria-current={j === i || undefined}
              sx={{ width: 32, height: 32, borderRadius: 4 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: j === i ? r.primary : r.outlineVariant }} />
            </ButtonBase>
          ))}
        </Stack>
        ) : undefined} />
    </Box>
  );

  if (desktop) {
    return (
      <Dialog open={open} onClose={onClose} scroll="body" aria-labelledby="code-title"
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(theme.direction === "rtl" ? -1 : 1); if (e.key === "ArrowLeft") step(theme.direction === "rtl" ? 1 : -1); }}
        PaperProps={{ sx: { borderRadius: 7, bgcolor: r.surfaceContainerHigh, backgroundImage: "none", width: 560, maxWidth: "calc(100% - 48px)" } }}>
        <DialogTitle id="code-title" variant="h3" component="h2" sx={{ px: 3, pt: 3, pb: 2, display: "flex", alignItems: "baseline", gap: 2 }}>
          <Box component="span" sx={{ flex: 1 }}>{cardTitle(card.kind)}</Box>
          {counter && <Typography variant="body2" color="text.secondary" component="span">{counter}</Typography>}
        </DialogTitle>
        <DialogContent sx={{ px: 3 }}>{content}</DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
          <Button variant="contained" color="secondary" startIcon={<Close />} onClick={onClose}>{t("Close")}</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog fullScreen open={open} onClose={onClose} aria-labelledby="code-title" PaperProps={{ sx: { bgcolor: r.surface, backgroundImage: "none" } }}>
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ px: 0.5, pr: 2, pt: 1, pb: 1, position: "sticky", top: 0, bgcolor: r.surface, zIndex: 1 }}>
        <IconButton onClick={onClose} aria-label={t("Close")} sx={{ width: 48, height: 48 }}><Close /></IconButton>
        <Typography id="code-title" variant="h3" component="h2" sx={{ flex: 1 }}>{cardTitle(card.kind)}</Typography>
        {counter && <Typography variant="body2" color="text.secondary">{counter}</Typography>}
      </Stack>
      <Box sx={{ px: 2, pb: 4 }}>{content}</Box>
    </Dialog>
  );
}

const NONE = new Set<string>();

/** One card's code and explanation. Builds the code when shown. */
function CardBody({ card, desktop, left, setLeft, dots, onClose }: { card: CodeCard; desktop: boolean; left: Set<string>; setLeft: (s: Set<string>) => void; dots?: ReactNode; onClose: () => void }) {
  const r = useTheme().roles;
  const { source, kind } = card;
  const [bg, fg] = cardColours(r, kind);
  const index = usePersonIndex(source.patientId);
  const patient = useQuery({ queryKey: [source.provider.id, source.patientId, "Patient"], queryFn: () => source.getPatient() });
  const name = patient.data ? patientName(patient.data) : "";
  const [code, setCode] = useState<Code | null>(null);
  const [failed, setFailed] = useState(false);
  const [tooBig, setTooBig] = useState(false);
  const [madeAt] = useState(() => new Date().toISOString());

  // Vaccination history: what there is to choose from.
  const vax = useQuery({ queryKey: [source.provider.id, source.patientId, "vax-share"], queryFn: () => loadVaccinations(source), enabled: kind === "vaccinations" });
  const vaccines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of vax.data?.entries ?? []) counts.set(e[0], (counts.get(e[0]) ?? 0) + 1);
    return [...counts];
  }, [vax.data]);
  const chosen = useMemo(() => (vax.data?.entries ?? []).filter((e) => !left.has(e[0])), [vax.data, left]);

  useEffect(() => {
    let live = true;
    setCode(null);
    setFailed(false);
    setTooBig(false);
    if (kind === "summary") {
      makeSummaryCode(source).then((c) => live && setCode(c), () => live && setFailed(true));
    } else if (vax.data && chosen.length) {
      encodeVaxRecord(buildVaxRecord(source.provider.name, vax.data.patient, chosen))
        .then(async (d) => {
          const url = vaxUrl(d);
          if (url.length > MAX_URL) { if (live) setTooBig(true); return null; }
          return { url, svg: await qrSvg(url) };
        })
        .then((c) => live && setCode(c), () => live && setFailed(true));
    } else if (vax.isError) setFailed(true);
    return () => { live = false; };
  }, [kind, source, vax.data, vax.isError, chosen]);

  const empty = kind === "vaccinations" && !!vax.data && (!chosen.length || tooBig);
  const toggle = (v: string) => { const s = new Set(left); if (s.has(v)) s.delete(v); else s.add(v); setLeft(s); };
  const born = patient.data?.birthDate ? t("Born {date}", { date: formatDate(patient.data.birthDate) }) : "";

  return (
    <Stack spacing={2}>
      <Stack spacing={2} alignItems="center" sx={{ bgcolor: bg, color: fg, borderRadius: 7, p: 2.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ alignSelf: "stretch" }}>
          {/* The person's own avatar colour, as everywhere else in the app. */}
          {name ? <PersonAvatar name={name} index={index} /> : <Skeleton variant="circular" width={40} height={40} />}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" component="p" sx={{ fontWeight: 500 }} {...bidi(name)}>{name || <Skeleton width={120} />}</Typography>
            {born && <Typography variant="body2">{born}</Typography>}
          </Box>
        </Stack>
        <Box role="img" aria-label={kind === "summary" ? t("QR code for your patient summary") : t("QR code for your vaccination history")} aria-hidden={empty || undefined}
          sx={{ width: desktop ? 260 : "min(300px, 74vw)", aspectRatio: "1", bgcolor: "#ffffff", borderRadius: 4, opacity: empty ? 0.3 : 1, "& svg": { display: "block", width: "100%", height: "100%" } }}>
          {code ? <Box dangerouslySetInnerHTML={{ __html: code.svg }} sx={{ width: "100%", height: "100%", borderRadius: 4, overflow: "hidden" }} /> : !failed && !empty && <Skeleton variant="rectangular" width="100%" height="100%" sx={{ borderRadius: 4 }} aria-label={t("Preparing your summary…")} />}
        </Box>
        <Typography variant="caption" sx={{ textAlign: "center" }}>
          {t("Copy from {provider} · as of {date}", { provider: source.provider.name, date: formatDate(madeAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
        </Typography>
      </Stack>
      {dots}

      {failed && <Alert severity="error">{t("We couldn’t create the code. Try again.")}</Alert>}
      {!desktop && (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ bgcolor: r.surfaceContainerLow, borderRadius: 3, px: 2, py: 1.5 }}>
          <LightMode sx={{ color: r.onSurfaceVariant, fontSize: 20 }} />
          <Typography variant="body2" color="text.secondary">{t("Turn up your screen brightness so the code scans easily.")}</Typography>
        </Stack>
      )}

      {kind === "summary" ? (
        <>
          <Typography>{t("Show this code to your healthcare provider. When they scan it, they’ll see your International Patient Summary in their browser: allergies, conditions, medicines, immunizations and recent results.")}</Typography>
          {code?.trimmed && <Note>{t("Some older results were left out so the code stays easy to scan.")}</Note>}
        </>
      ) : (
        <>
          <Typography>{t("Show this code to a clinic or health worker. When they scan it, they’ll see the vaccines you choose below in their browser.")}</Typography>
          {vax.data && !chosen.length && <Alert severity="info">{t("Choose at least one vaccine to share.")}</Alert>}
          {tooBig && <Alert severity="warning">{t("Too many vaccines for one code. Choose fewer.")}</Alert>}
          {vaccines.length > 0 && (
            <Box component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
              <Typography component="legend" variant="h5" sx={{ mb: 0.5 }}>{t("Vaccines to include")}</Typography>
              <FormGroup>
                {vaccines.map(([v, count]) => (
                  <FormControlLabel key={v} control={<Checkbox checked={!left.has(v)} onChange={() => toggle(v)} />}
                    label={<><Box component="span" {...bidi(v)}>{v}</Box><Typography component="span" variant="body2" color="text.secondary"> · {tn(count, "{n} dose", "{n} doses")}</Typography></>}
                    sx={{ minHeight: 48, mr: 0 }} />
                ))}
              </FormGroup>
            </Box>
          )}
          <Note>{t("This is a copy of what {provider} shared with you, not an official vaccination certificate. Where proof of vaccination is required, such as yellow fever at some borders, show the certificate from your vaccination centre.", { provider: source.provider.name })}</Note>
        </>
      )}
      <Note>{t("The summary is held in the code itself, so nothing is uploaded or stored online. Anyone who scans it can read it, so only show it to people you trust.")}</Note>
      {/* Phones: a large Close above the link (desktop dialogs have Close in their actions). */}
      <Stack spacing={1} alignItems={desktop ? "flex-start" : "stretch"}>
        {!desktop && <Button variant="contained" color="secondary" startIcon={<Close />} onClick={onClose} sx={recordButtonSx}>{t("Close")}</Button>}
        {code && <Button startIcon={<OpenInNew />} href={code.url} target="_blank" rel="noopener" sx={{ minHeight: 48, ml: desktop ? -1 : 0 }}>{t("Open summary page")}</Button>}
      </Stack>
    </Stack>
  );
}
