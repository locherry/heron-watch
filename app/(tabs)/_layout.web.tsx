import { router, Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useTheme } from "expo-router/react-navigation";
import { PanelLeft } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, useWindowDimensions, View } from "react-native";
import { Icon } from "~/components/ui/icon";
import { Text } from "~/components/ui/text";
import { constants } from "~/lib/constants";
import { useAuth } from "~/lib/hooks/useAuth";
import { useIsAdmin } from "~/lib/hooks/useIsAdmin";
import { TABS } from "~/lib/tabs";
import { capitalizeFirst } from "~/lib/utils";

export const unstable_settings = { anchor: "home" };

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 60;
const ITEM_CLASS =
  "flex-row items-center rounded-md m-1 py-2 px-3 hover:bg-muted";

export default function TabLayout() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;
  const { colors } = useTheme();
  const [collapsed, setCollapsed] = useState(false);

  const isAuthenticated = useAuth();
  const isAdmin = useIsAdmin(isAuthenticated);
  if (isAuthenticated === null || isAdmin === null) return null;

  const visibleTabs = TABS.filter((tab) => !tab.adminOnly || isAdmin);

  const renderSidebar = ({ state }: BottomTabBarProps) => (
    <View
      style={{
        width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
        backgroundColor: colors.card,
        borderRightWidth: 1,
        borderRightColor: colors.border,
      }}
    >
      <Pressable
        onPress={() => setCollapsed((c) => !c)}
        accessibilityRole="button"
        accessibilityLabel={constants.appName}
        accessibilityState={{ expanded: !collapsed }}
        className={ITEM_CLASS}
      >
        {!collapsed && (
          <>
            <Image
              source={require("~/assets/images/icon.png")}
              style={{ width: 24, height: 24 }}
            />
            <Text className="ml-3 flex-1" numberOfLines={1}>
              {constants.appName}
            </Text>
          </>
        )}
        <Icon size={24} as={PanelLeft} />
      </Pressable>

      {visibleTabs.map((tab) => {
        const focused = state.routes[state.index]?.name === tab.name;
        const color = focused ? "text-foreground" : "text-muted-foreground";
        const label = capitalizeFirst(t(tab.labelKey));

        return (
          <Pressable
            key={tab.name}
            onPress={() => router.navigate(`/${tab.name}`)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            className={`${ITEM_CLASS} ${focused ? "bg-muted" : ""}`}
          >
            <Icon size={24} as={tab.icon} className={color} />
            {!collapsed && (
              <Text className={`ml-3 text-base font-medium ${color}`}>
                {label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={isLargeScreen ? renderSidebar : undefined}
      screenOptions={{
        headerShown: false,
        animation: "fade",
        freezeOnBlur: true,
        tabBarPosition: isLargeScreen ? "left" : "bottom",
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: capitalizeFirst(t(tab.labelKey)),
            href: tab.adminOnly && !isAdmin ? null : undefined,
            tabBarIcon: ({ color }) => <tab.icon color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
