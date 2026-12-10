import { useState, type ReactNode } from "react";
import { ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import { CheckCircle } from "./icons";

export interface Choice<V extends string> { value: V; label: string; secondary?: string; lang?: string }

/** A single-choice menu. `trigger` gets the open handler and the current choice. */
export default function ChoiceMenu<V extends string>({ label, choices, value, onChange, trigger }: {
  label: string;
  choices: Choice<V>[];
  value: V;
  onChange: (v: V) => void;
  trigger: (open: (el: HTMLElement) => void, current: Choice<V>) => ReactNode;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = choices.find((c) => c.value === value) ?? choices[0]!;
  return (
    <>
      {trigger(setAnchor, current)}
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} MenuListProps={{ "aria-label": label }}>
        {choices.map((c) => (
          <MenuItem key={c.value} lang={c.lang} selected={c.value === value} aria-checked={c.value === value} role="menuitemradio"
            onClick={() => { setAnchor(null); if (c.value !== value) onChange(c.value); }} sx={{ minWidth: 220, minHeight: 48 }}>
            <ListItemText primary={c.label} secondary={c.secondary} />
            {c.value === value && <ListItemIcon sx={{ minWidth: 0, ml: 2 }}><CheckCircle fontSize="small" /></ListItemIcon>}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
