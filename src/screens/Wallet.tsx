import { useState } from "react";
import { Box, ButtonBase, Skeleton, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import { Description, QrCode, Vaccines, CloudOff } from "../components/icons";
import { bidi, Note, Page, StatusChip } from "../components/ui";
import { PersonAvatar } from "../components/PatientSwitcher";
import { CodeViewer, cardColours, cardTitle, type CodeCard } from "../components/ShareSummary";
import { usePatients, useSource } from "../session";
import type { DataSource, PatientChoice } from "../fhir/source";
import { t, tn } from "../i18n";

/**
 * Wallet: share codes for everyone this sign-in can see, two cards each. Cards are unsigned
 * copies of what the provider shares; tapping one opens the code view. Signed credentials
 * (digital ICVP, SMART Health Cards) would be added here as "Verified" cards once issuers offer
 * them; the app never makes its own. Offline keeping is planned separately (it stores health data
 * on the device), so it shows as coming soon.
 */
export default function Wallet() {
  const source = useSource();
  const patients = usePatients();
  const r = useTheme().roles;
  const [open, setOpen] = useState<{ cards: CodeCard[]; start: number } | null>(null);

  return (
    <Page title={t("Wallet")} subtitle={t("Choose a card to show its code. Cards are copies from {provider}.", { provider: source.provider.name })} switcher={false} maxWidth={1200}>
      {patients.isPending && <Skeleton variant="rounded" height={180} sx={{ borderRadius: 5 }} />}
      <Box sx={{ display: "grid", gap: { xs: 3, md: 3 }, gridTemplateColumns: { xs: "1fr", md: "repeat(auto-fill, minmax(300px, 1fr))" }, alignItems: "start" }}>
        {patients.data?.map((p, i) => (
          <Person key={p.id} person={p} index={i} source={p.id === source.patientId ? source : source.withPatient(p.id)}
            onOpen={(cards, start) => setOpen({ cards, start })} />
        ))}
      </Box>

      <Stack direction="row" spacing={2} sx={{ bgcolor: r.surfaceContainerLow, borderRadius: 4, p: 2, maxWidth: 560 }}>
        <CloudOff sx={{ color: r.onSurfaceVariant, mt: "2px" }} />
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h5" component="h2">{t("Use your cards without signal")}</Typography>
            <StatusChip tone="neutral" label={t("Coming soon")} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{t("Keeping the latest codes on this phone for places with poor connection will come in a later version.")}</Typography>
        </Box>
      </Stack>
      <Box sx={{ maxWidth: 560 }}>
        <Note>{t("These cards aren’t official certificates. In future, signed certificates from a vaccination centre or health ministry could appear here, marked Verified.")}</Note>
      </Box>

      {open && <CodeViewer open onClose={() => setOpen(null)} cards={open.cards} start={open.start} />}
    </Page>
  );
}

function Person({ person, index, source, onOpen }: { person: PatientChoice; index: number; source: DataSource; onOpen: (cards: CodeCard[], start: number) => void }) {
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  const cards: CodeCard[] = [{ kind: "summary", source }, { kind: "vaccinations", source }];
  // How many vaccines there are, for the card's subtitle.
  const imms = useQuery({
    queryKey: [source.provider.id, source.patientId, "Immunization", "count"],
    queryFn: async () => ((await source.supports("Immunization")) ? (await source.search<fhir4.Immunization>("Immunization")).filter((i) => i.status === "completed").map((i) => i.vaccineCode?.text ?? i.vaccineCode?.coding?.[0]?.code ?? "") : []),
  });
  const vaccines = new Set(imms.data ?? []).size;

  return (
    <Stack spacing={1.5} component="section" aria-label={person.name}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <PersonAvatar name={person.name} index={index} />
        <Box>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 500, lineHeight: "24px" }} {...bidi(person.name)}>{person.name}</Typography>
          <Typography variant="body2" color="text.secondary">{person.relation}</Typography>
        </Box>
      </Stack>
      {/* Phones: two tiles side by side. Desktop: full cards stacked in the person's column. */}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: wide ? "1fr" : "1fr 1fr" }}>
        {cards.map((c, j) => (
          <WalletCard key={c.kind} card={c} full={wide} person={person.name} provider={source.provider.name}
            detail={c.kind === "summary" ? (wide ? t("Allergies, conditions, medicines, vaccines and recent results") : t("For healthcare providers")) : imms.data ? tn(vaccines, "{n} vaccine", "{n} vaccines") : "…"}
            onClick={() => onOpen(cards, j)} />
        ))}
      </Box>
    </Stack>
  );
}

function WalletCard({ card, full, person, provider, detail, onClick }: { card: CodeCard; full: boolean; person: string; provider: string; detail: string; onClick: () => void }) {
  const r = useTheme().roles;
  const [bg, fg] = cardColours(r, card.kind);
  const Icon = card.kind === "summary" ? Description : Vaccines;
  return (
    <ButtonBase onClick={onClick} aria-haspopup="dialog" aria-label={t("Show code: {card}, {name}", { card: cardTitle(card.kind), name: person })}
      sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", textAlign: "start", bgcolor: bg, color: fg, borderRadius: full ? 6 : 5, p: full ? 2.5 : 2, gap: full ? 1 : 1.5, minHeight: full ? 0 : 136,
        transition: "box-shadow 150ms, filter 150ms", "&:hover": { filter: "brightness(0.97)" }, "&.Mui-focusVisible": { outline: `3px solid ${r.primary}`, outlineOffset: 2 } }}>
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Icon />
        {full ? <Typography variant="subtitle1" component="span" sx={{ fontWeight: 500, flex: 1 }}>{cardTitle(card.kind)}</Typography> : <Box sx={{ flex: 1 }} />}
        <QrCode sx={{ fontSize: 20 }} />
      </Stack>
      {!full && <Typography variant="subtitle1" component="span" sx={{ fontWeight: 500, lineHeight: "22px" }}>{cardTitle(card.kind)}</Typography>}
      <Typography variant="body2" component="span" sx={{ opacity: full ? 1 : 0.85 }}>{detail}</Typography>
      {full && <Typography variant="caption" component="span" sx={{ opacity: 0.85 }}>{t("Copy from {provider}", { provider })}</Typography>}
    </ButtonBase>
  );
}
