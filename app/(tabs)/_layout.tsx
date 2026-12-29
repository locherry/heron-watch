import { NativeTabs } from "expo-router/native-tabs";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { useAuth } from "~/lib/hooks/useAuth";
import { useIsAdmin } from "~/lib/hooks/useIsAdmin";
import { TABS } from "~/lib/tabs";
import { TAB_BAR, THEME } from "~/lib/theme";
import { capitalizeFirst } from "~/lib/utils";

export const unstable_settings = { anchor: "home" };

export default function TabLayout() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const mode = colorScheme === "dark" ? "dark" : "light";
  const theme = THEME[mode];
  const tabBar = TAB_BAR[mode];

  const isAuthenticated = useAuth();
  const isAdmin = useIsAdmin(isAuthenticated);
  if (isAuthenticated === null || isAdmin === null) return null;

  return (
    <NativeTabs
      backgroundColor={tabBar.background}
      tintColor={theme.primary}
      iconColor={{ default: theme.mutedForeground, selected: theme.primary }}
      labelStyle={{
        default: {
          color: theme.mutedForeground,
          fontSize: 12,
          fontWeight: "500",
        },
        selected: { color: theme.primary, fontSize: 12, fontWeight: "600" },
      }}
      indicatorColor={tabBar.indicator}
      rippleColor={tabBar.indicator}
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger
          key={tab.name}
          name={tab.name}
          hidden={tab.adminOnly && !isAdmin}
        >
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>
            {capitalizeFirst(t(tab.labelKey))}
          </NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
