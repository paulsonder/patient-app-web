import type { ReactNode } from "react";
import ChoiceMenu from "./ChoiceMenu";
import { languages, t, useI18n, type Locale } from "../i18n";

/** Language picker. `trigger` gets the open handler and the current language's name. */
export default function LanguageMenu({ trigger }: { trigger: (open: (el: HTMLElement) => void, current: string) => ReactNode }) {
  const { locale, setLocale } = useI18n();
  return (
    <ChoiceMenu<Locale> label={t("Language")} value={locale} onChange={setLocale}
      choices={languages.map((l) => ({ value: l.code, label: l.name, lang: l.tag }))}
      trigger={(open, current) => trigger(open, current.label)} />
  );
}
