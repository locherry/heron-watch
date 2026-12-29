import { useTheme } from "@react-navigation/native";
import { Tabs, usePathname } from "expo-router";
import { Drawer } from "expo-router/drawer";
import {
  House,
  LucideIcon,
  PanelLeft,
  Settings,
  Shield,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Platform,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Row from "~/components/layout/Row";
import { Icon } from "~/components/ui/icon";
import { Text } from "~/components/ui/text";
import { constants } from "~/lib/constants";
import { useAuth } from "~/lib/hooks/useAuth";
import { capitalizeFirst } from "~/lib/utils";

export const unstable_settings = {
  anchor: "home",
};
const tabLabelKeys = {
  home: "tabBar.home",
  settings: "tabBar.settings",
  admin: "tabBar.admin",
} as const;

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 60;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  // Cast to a plain string signature: the typed i18next keys make the type checker too slow here
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;
  const { colors } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const toggleDrawer = () => setCollapsed((c) => !c);
  const drawerWidth = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  const NavigationOptions = [
    {
      title: capitalizeFirst(t("tabBar.settings")),
      path: "settings",
      icon: Settings,
    },
    { title: capitalizeFirst(t("tabBar.home")), path: "home", icon: House },
    { title: capitalizeFirst(t("tabBar.admin")), path: "admin", icon: Shield },
  ] satisfies { title: string; path: string; icon: LucideIcon }[];

  const pathname = usePathname();
  const pathSegment = pathname?.split("/").pop();
  const currentRoute = NavigationOptions.some((opt) => opt.path === pathSegment)
    ? pathSegment
    : "home";

  // Check authentication (all hooks must run before this early return)
  const isAuthenticated = useAuth();
  if (isAuthenticated === null) return null;

  return isLargeScreen ? (
    <Drawer
      screenOptions={{
        drawerType: "permanent",
        drawerStyle: {
          backgroundColor: colors.card,
          paddingLeft: insets.left,
          marginTop: insets.top,
          width: drawerWidth,
          flexShrink: 0,
        },
        headerShown: false,
      }}
      drawerContent={(props) => (
        <View style={{ flex: 1, backgroundColor: colors.card }}>
          <TouchableOpacity
            onPress={toggleDrawer}
            className="flex-row items-center rounded-md m-1 py-2 px-3 hover:bg-muted"
          >
            {!collapsed ? (
              <Row className="flex-1 items-center">
                <Image
                  source={require("~/assets/images/icon.png")}
                  style={{ width: 24, height: 24 }}
                  className="w-6 h-6 shrink-0"
                />
                <Text className="ml-3 flex-1" numberOfLines={1}>
                  {constants.appName}
                </Text>
                <Icon size={24} as={PanelLeft} />
              </Row>
            ) : (
              <Icon size={24} as={PanelLeft} />
            )}
          </TouchableOpacity>

          {props.state.routes.map((route, index) => {
            const focused = index === props.state.index;
            const icon = NavigationOptions.find(
              (opt) => opt.path === route.name,
            )?.icon as LucideIcon;

            return (
              <TouchableOpacity
                key={route.key}
                onPress={() => props.navigation.navigate(route.name)}
                className={`flex-row items-center rounded-md m-1 py-2 px-3 hover:bg-muted ${
                  focused ? "bg-muted" : ""
                }`}
              >
                <Icon
                  size={24}
                  as={icon}
                  className={
                    focused ? "text-foreground" : "text-muted-foreground"
                  }
                />
                {!collapsed && (
                  <Text
                    className={`ml-3 text-base font-medium ${
                      focused ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {capitalizeFirst(
                      t(tabLabelKeys[route.name as keyof typeof tabLabelKeys]),
                    )}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    >
      {NavigationOptions.map((option) => (
        <Drawer.Screen
          key={option.path}
          name={option.path}
          options={{
            drawerLabel: option.title,
            drawerIcon: ({ color }) => <Icon as={option.icon} color={color} />,
          }}
        />
      ))}
    </Drawer>
  ) : (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          ...(Platform.OS === "ios" ? { position: "absolute" as const } : {}),
        },
      }}
    >
      {NavigationOptions.map((option) => (
        <Tabs.Screen
          key={option.path}
          name={option.path}
          options={{
            title: option.title,
            tabBarIcon: ({ color }) => <option.icon color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
