import { Bell, Building2, Compass, FileText, HardHat, Home, KeyRound, MessagesSquare, Signpost, UserCheck } from "lucide-react";
import type { NavId } from "@/lib/nav";

// The same icon for the same door everywhere (the homepage tiles use these too).
export const NAV_ICON: Record<NavId, typeof Compass> = {
  start: Compass,
  names: MessagesSquare,
  one: UserCheck,
  quote: FileText,
  house: Home,
  watch: Bell,
  buy: KeyRound,
  sell: Signpost,
  adu: Building2,
  pro: HardHat,
};

