import { useState, type ReactNode } from "react";
import { ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import { CheckCircle } from "./icons";
import { languages, t, useI18n } from "../i18n";

/** Language picker. `trigger` gets the open handler and the current language's name. */
export default function LanguageMenu({ trigger }: { trigger: (open: (el: HTMLElement) => void, current: string) => ReactNode }) {
  const { locale, setLocale } = useI18n();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = languages.find((l) => l.code === locale)!.name;
  return (
    <>
      {trigger(setAnchor, current)}
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} MenuListProps={{ "aria-label": t("Language") }}>
        {languages.map((l) => (
          <MenuItem key={l.code} lang={l.tag} selected={l.code === locale} onClick={() => { setAnchor(null); if (l.code !== locale) setLocale(l.code); }} sx={{ minWidth: 200, minHeight: 48 }}>
            <ListItemText>{l.name}</ListItemText>
            {l.code === locale && <ListItemIcon sx={{ minWidth: 0, ml: 2 }}><CheckCircle fontSize="small" /></ListItemIcon>}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
