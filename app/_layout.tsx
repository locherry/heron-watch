import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PortalHost } from "@rn-primitives/portal";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ThemeProvider } from "expo-router/react-navigation";
import * as ScreenOrientation from "expo-screen-orientation";
import { useColorScheme } from "nativewind";
import * as React from "react";
import { LogBox, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ToastProvider } from "~/components/ui/toast";
import "~/global.css";
import { useApplyUserPreferences } from "~/lib/hooks/useApplyUserPreferences";
import { NAV_THEME } from "~/lib/theme";
// Initializes i18n (side-effect import)
import "../translations/i18n";

/* -------------------------------------------------------------------------- */
/*                 Deprecation warnings coming from dependencies              */
/* -------------------------------------------------------------------------- */

const IGNORED_WARNINGS = [
  '"shadow*" style props are deprecated',
  "pointerEvents is deprecated",
  "style.tintColor is deprecated",
  "SafeAreaView has been deprecated",
];

// Native
LogBox.ignoreLogs(IGNORED_WARNINGS);

// Web: LogBox does not filter the browser console
if (Platform.OS === "web") {
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const [message] = args;
    if (
      typeof message === "string" &&
      IGNORED_WARNINGS.some((ignored) => message.includes(ignored))
    ) {
      return;
    }
    originalWarn(...args);
  };
}

/* Catches runtime errors in the navigation tree */
export { ErrorBoundary } from "expo-router";

const queryClient = new QueryClient();

// useLayoutEffect avoids flicker, but must not run during static rendering,
// where there is no window
const useIsomorphicLayoutEffect =
  Platform.OS === "web" && typeof window === "undefined"
    ? React.useEffect
    : React.useLayoutEffect;

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const { applyPreferences } = useApplyUserPreferences();
  const [isReady, setIsReady] = React.useState(false);

  // Runs once on mount
  useIsomorphicLayoutEffect(() => {
    // Load language and theme. Render the app even if this fails.
    applyPreferences()
      .catch((err) => console.warn("Could not apply preferences:", err))
      .finally(() => setIsReady(true));

    if (Platform.OS === "web") {
      // Prevents a white flash on overscroll
      document.documentElement.classList.add("bg-background");
      document.title = "Heron Watch";
    } else {
      // Let the screen follow the device orientation
      ScreenOrientation.unlockAsync().catch((err) =>
        console.warn("Could not unlock screen orientation:", err),
      );
    }
  }, []);

  // Avoids a flash of the wrong theme or language
  if (!isReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider
          value={colorScheme === "dark" ? NAV_THEME.dark : NAV_THEME.light}
        >
          <BottomSheetModalProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </BottomSheetModalProvider>
          {/* Target for modals, tooltips and other portals */}
          <PortalHost />
          {/* Last, so toasts appear above everything else */}
          <ToastProvider />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
