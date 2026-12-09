import { SvgIcon, type SvgIconProps } from "@mui/material";
import { iconPaths } from "../theme/icons";

// Navigation and referral icons from the Figma file (Material Symbols).
export function MyCareIcon(props: SvgIconProps) {
  return <SvgIcon {...props}><path d={iconPaths.myCare} /></SvgIcon>;
}
export function MedicalHistoryIcon(props: SvgIconProps) {
  return <SvgIcon {...props}><path d={iconPaths.medicalHistory} /></SvgIcon>;
}
export function InboxIcon(props: SvgIconProps) {
  return <SvgIcon {...props}><path d={iconPaths.inbox} /></SvgIcon>;
}
export function ReferralIcon(props: SvgIconProps) {
  return <SvgIcon {...props}><path d={iconPaths.referral} /></SvgIcon>;
}
