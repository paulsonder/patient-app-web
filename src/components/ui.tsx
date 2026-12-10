import type { ReactNode } from "react";
import { ArrowBack, ChevronRight, CloudOff, Info as InfoOutlined, Refresh } from "./icons";
import { Box, Button, Chip, useMediaQuery, IconButton, List, ListItemButton, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import { patientName, type Tone } from "../fhir/mappers";
import { usePatient, useSource } from "../session";
import PatientSwitcher from "./PatientSwitcher";
import { midSentence, t } from "../i18n";

/** `emphasis`: filled Primary, for chips on a tonal (Secondary container) card, where the tonal chip colours disappear. */
/**
 * Record data (medicine names, doses, values) is often in a left-to-right script
 * even when the interface is Arabic or Urdu. Text with no right-to-left letters is
 * marked left-to-right, so "1 tablet a day" or "7.2 %" keep their order, while
 * staying aligned to the start of the line like everything else.
 */
export function bidi(text: ReactNode): { dir?: "ltr"; className?: string } {
  return typeof text === "string" && /[A-Za-z0-9]/.test(text) && !/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(text) ? { dir: "ltr", className: "ltr-data" } : {};
}

export function StatusChip({ tone, label }: { tone: Tone | "emphasis"; label: string }) {
  const r = useTheme().roles;
  const map: Record<Tone | "emphasis", [string, string]> = {
    emphasis: [r.primary, r.onPrimary],
    error: [r.errorContainer, r.onErrorContainer],
    warning: [r.tertiaryContainer, r.onTertiaryContainer],
    success: [r.successContainer, r.onSuccessContainer],
    neutral: [r.surfaceContainerHigh, r.onSurfaceVariant],
    info: [r.primaryContainer, r.onPrimaryContainer],
  };
  const [bg, fg] = map[tone];
  return <Chip size="small" label={label} sx={{ bgcolor: bg, color: fg }} />;
}

export function IconBubble({ icon, tone = "neutral", size = 40 }: { icon: ReactNode; tone?: "neutral" | "accent" | "alert"; size?: number }) {
  const r = useTheme().roles;
  const [bg, fg] = tone === "accent" ? [r.secondaryContainer, r.onSecondaryContainer] : tone === "alert" ? [r.errorContainer, r.onErrorContainer] : [r.surfaceContainerHigh, r.onSurfaceVariant];
  return (
    <Box sx={{ width: size, height: size, borderRadius: "50%", bgcolor: bg, color: fg, display: "grid", placeItems: "center", flexShrink: 0, "& svg": { fontSize: size * 0.5 } }} aria-hidden>
      {icon}
    </Box>
  );
}

/**
 * Page header: headline title, body subtitle, 32px above (24px on phone), 24px below.
 * The subtitle defaults to whose record this is and where it comes from, on every page
 * with the person switcher, so it is always clear whose profile you are viewing.
 */
export function Page({ title, subtitle, back, actions, children, maxWidth = 1100, switcher = true }: { title: ReactNode; subtitle?: ReactNode; back?: boolean; actions?: ReactNode; children: ReactNode; maxWidth?: number; switcher?: boolean }) {
  const navigate = useNavigate();
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  const patient = usePatient();
  const source = useSource();
  const sub = subtitle ?? (switcher && patient.data ? t("{name} · from {provider}", { name: patientName(patient.data), provider: source.provider.name }) : undefined);
  return (
    <Box component="main" sx={{ maxWidth, mx: "auto", pt: { xs: 3, md: 4 }, pb: 4, px: { xs: 2, md: 0 } }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
        {back && (
          <IconButton aria-label={t("Back")} onClick={() => navigate(-1)} sx={{ ml: -1 }}>
            <ArrowBack />
          </IconButton>
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 24, md: 28 }, lineHeight: { xs: "32px", md: "36px" } }}>
            {title}
          </Typography>
          {sub && (
            <Typography variant="body2" color="text.secondary">
              {sub}
            </Typography>
          )}
        </Box>
        {actions}
        {switcher && patient.data && <PatientSwitcher name={patientName(patient.data)} detailed={wide} />}
      </Stack>
      <Stack spacing={2}>{children}</Stack>
    </Box>
  );
}

/** `flush`: for cards that hold a list — rows run edge to edge (hover and dividers reach the card edge). */
export function Card({ title, action, children, tone, sx, flush }: { title?: string; action?: ReactNode; children: ReactNode; tone?: "accent"; sx?: object; flush?: boolean }) {
  const r = useTheme().roles;
  return (
    <Paper sx={{ p: 2, ...(flush && { px: 0, py: 1, overflow: "hidden" }), borderRadius: 4, bgcolor: tone === "accent" ? r.secondaryContainer : r.surfaceContainerLow, color: tone === "accent" ? r.onSecondaryContainer : undefined, ...sx }}>
      {(title || action) && (
        <Stack direction="row" alignItems="center" sx={{ mb: 1, ...(flush && { px: 2, pt: 1, mb: 0.5 }) }}>
          {title && (
            <Typography variant="h4" component="h2" sx={{ flex: 1 }} {...bidi(title)}>
              {title}
            </Typography>
          )}
          {action}
        </Stack>
      )}
      {children}
    </Paper>
  );
}

export function Row({ icon, iconTone, title, subtitle, meta, trailing, onClick, chevron = !!onClick }: { icon?: ReactNode; iconTone?: "neutral" | "accent" | "alert"; title: ReactNode; subtitle?: ReactNode; meta?: ReactNode; trailing?: ReactNode; onClick?: (e: React.MouseEvent<HTMLElement>) => void; chevron?: boolean }) {
  const content = (
    <>
      {icon && <IconBubble icon={icon} tone={iconTone} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1" {...bidi(title)}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" {...bidi(subtitle)}>{subtitle}</Typography>}
        {meta && <Box sx={{ mt: 0.5, display: "flex", gap: 0.75, flexWrap: "wrap" }}>{meta}</Box>}
      </Box>
      {trailing}
      {chevron && <ChevronRight sx={{ color: "text.secondary" }} />}
    </>
  );
  const sx = { display: "flex", alignItems: meta ? "flex-start" : "center", gap: 2, px: 2, borderRadius: 0, "--divider-inset": icon ? "72px" : "16px" };
  return onClick ? (
    <ListItemButton className="list-row" onClick={onClick} sx={sx}>{content}</ListItemButton>
  ) : (
    <Box className="list-row" sx={{ ...sx, py: 1.5 }}>{content}</Box>
  );
}

/** A list on a white card, as used for "All records" on History. */
export function ListCard({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <Paper sx={(t) => ({ borderRadius: 4, py: 1, overflow: "hidden", bgcolor: t.roles.surfaceContainerLow })}>
      <List disablePadding aria-label={label}>{children}</List>
    </Paper>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ color: "text.secondary", px: 0.5 }}>
      <InfoOutlined sx={{ fontSize: 20, mt: "1px" }} aria-hidden />
      <Typography variant="body2">{children}</Typography>
    </Stack>
  );
}

/** Section title above a card, as "All records" on History. Leave 16px to the card below. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Typography variant="h4" component="h2" sx={{ pt: 1 }}>
      {children}
    </Typography>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Typography variant="h5" component="h2" color="text.secondary" sx={{ px: 1, pt: 1 }}>
      {children}
    </Typography>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  const r = useTheme().roles;
  return (
    <Stack alignItems="center" spacing={2} sx={{ textAlign: "center", py: 8, px: 4, maxWidth: 420, mx: "auto" }}>
      <Box sx={{ width: 96, height: 96, borderRadius: "50%", bgcolor: r.surfaceContainerHigh, color: r.onSurfaceVariant, display: "grid", placeItems: "center", "& svg": { fontSize: 40 } }} aria-hidden>
        {icon}
      </Box>
      <Typography variant="h3" component="h2">{title}</Typography>
      <Typography variant="body2" color="text.secondary">{body}</Typography>
      {action}
    </Stack>
  );
}

export function NotAvailable({ what, provider, icon }: { what: string; provider: string; icon: ReactNode }) {
  return <EmptyState icon={icon} title={t("{what} aren’t available yet", { what })} body={t("{provider} doesn’t share this with the app. Contact them directly if you have questions.", { provider })} />;
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <Stack spacing={1.5} aria-busy="true" aria-label={t("Loading")}>
      {Array.from({ length: rows }).map((_, i) => (
        <Stack key={i} direction="row" spacing={2} alignItems="center" sx={{ px: 2 }}>
          <Skeleton variant="circular" width={40} height={40} />
          <Box sx={{ flex: 1 }}>
            <Skeleton width="60%" />
            <Skeleton width="40%" />
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

export function ErrorState({ provider, onRetry }: { provider: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={<CloudOff />}
      title={t("We can’t reach {provider}", { provider })}
      body={t("Their system may be busy or down for maintenance. Try again in a few minutes.")}
      action={<Button variant="contained" startIcon={<Refresh />} onClick={onRetry}>{t("Try again")}</Button>}
    />
  );
}

/** Loading / error / unsupported wrapper for a useResources() query. */
export function QueryState<VM>({ q, what, icon, provider, children }: { q: { isPending: boolean; isError: boolean; refetch: () => unknown; data?: { supported: boolean; items: VM[] } }; what: string; icon: ReactNode; provider: string; children: (items: VM[]) => ReactNode }) {
  if (q.isPending) return <LoadingRows />;
  if (q.isError) return <ErrorState provider={provider} onRetry={() => q.refetch()} />;
  if (!q.data?.supported) return <NotAvailable what={what} provider={provider} icon={icon} />;
  if (!q.data.items.length) return <EmptyState icon={icon} title={t("No {what} recorded", { what: midSentence(what) })} body={t("{provider} hasn’t shared any {what} for you.", { provider, what: midSentence(what) })} />;
  return <>{children(q.data.items)}</>;
}
