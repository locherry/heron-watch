import { House, Settings, Shield } from "lucide-react-native";

export const TABS = [
  {
    name: "home",
    labelKey: "tabBar.home",
    icon: House,
    sf: "house.fill",
    md: "home",
    adminOnly: false,
  },
  {
    name: "settings",
    labelKey: "tabBar.settings",
    icon: Settings,
    sf: "gearshape.fill",
    md: "settings",
    adminOnly: false,
  },
  {
    name: "admin",
    labelKey: "tabBar.admin",
    icon: Shield,
    sf: "shield.fill",
    md: "shield",
    adminOnly: true,
  },
] as const;
