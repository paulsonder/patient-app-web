import { SvgIcon, type SvgIconProps } from "@mui/material";
import { symbols, type SymbolName } from "../theme/symbols";

/** All app icons: Material Symbols Rounded, outlined (see scripts/build-icons.ts). */
// Icons that point along the reading direction are mirrored in right-to-left languages.
const DIRECTIONAL = new Set<SymbolName>(["ChevronRight", "ArrowBack", "OpenInNew", "Logout"]);

function make(name: SymbolName) {
  const Icon = (props: SvgIconProps) => (
    <SvgIcon viewBox="0 -960 960 960" {...props} className={[props.className, DIRECTIONAL.has(name) && "flip-rtl"].filter(Boolean).join(" ") || undefined}>
      <path d={symbols[name].d} />
    </SvgIcon>
  );
  Icon.displayName = `${name}Icon`;
  return Icon;
}

export const MyCare = make("MyCare");
export const MedicalHistory = make("MedicalHistory");
export const Inbox = make("Inbox");
export const Referral = make("Referral");
export const Science = make("Science");
export const Medication = make("Medication");
export const Info = make("Info");
export const Description = make("Description");
export const ChevronRight = make("ChevronRight");
export const Warning = make("Warning");
export const Vaccines = make("Vaccines");
export const Person = make("Person");
export const LocalHospital = make("LocalHospital");
export const Image = make("Image");
export const Favorite = make("Favorite");
export const CalendarMonth = make("CalendarMonth");
export const Autorenew = make("Autorenew");
export const Assignment = make("Assignment");
export const Settings = make("Settings");
export const Search = make("Search");
export const Refresh = make("Refresh");
export const Place = make("Place");
export const Logout = make("Logout");
export const Language = make("Language");
export const Contrast = make("Contrast");
export const QrCode = make("QrCode");
export const OpenInNew = make("OpenInNew");
export const Print = make("Print");
export const Close = make("Close");
export const Group = make("Group");
export const ExpandMore = make("ExpandMore");
export const Download = make("Download");
export const CreditCard = make("CreditCard");
export const CloudOff = make("CloudOff");
export const CheckCircle = make("CheckCircle");
export const ArrowBack = make("ArrowBack");
export const Wallet = make("Wallet");
export const LightMode = make("LightMode");
export const License = make("License");
