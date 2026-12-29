/**
 * Stock group refers to the type of stock, whether it is "MP" (raw_materials) or "PF" (finished_products)
 * Stock category refers to the category of stock, e.g. "PF_G" | "MP_F"
 */

import { Link } from "expo-router";
import {
  ChevronRight,
  Forklift,
  Package,
  Plus,
  ServerCrash,
} from "lucide-react-native";
import { memo, useDeferredValue, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { ActionSortState } from "~/@types/action";
import RootView from "~/components/layout/RootView";
import Row from "~/components/layout/Row";
import { ActionTable } from "~/components/table/ActionTable";
import ToggleStock from "~/components/ToggleStock";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { constants } from "~/lib/constants";
import { useBreakpoint } from "~/lib/hooks/useBreakpoint";
import { useFetchQuery } from "~/lib/hooks/useFetchQuery";
import { capitalizeFirst } from "~/lib/utils";

type StockGroup = (typeof constants.stockGroups)[number];
type StockCategory = (typeof constants.stockCategories)[number];

const PAGE_SIZE = 10;
const NO_ACTIONS: never[] = [];

export default function Home() {
  const [stockGroup, setStockGroup] = useState<StockGroup>(
    constants.stockGroups[0],
  );
  const [selection, setSelection] = useState<{
    category: StockCategory;
    direction: 1 | -1;
  }>({ category: constants.stockCategories[0], direction: 1 });
  const [sorting, setSorting] = useState<ActionSortState | null>(null);

  // The tabs use `selection` right away, the content catches up just after
  const shown = useDeferredValue(selection);

  const changeStockCategory = (category: StockCategory) => {
    const order = constants.stockCategories;
    setSelection((previous) => ({
      category,
      direction:
        order.indexOf(category) > order.indexOf(previous.category) ? 1 : -1,
    }));
  };

  return (
    <RootView disableInsets={{ left: true }}>
      <ToggleStock
        stockGroup={stockGroup}
        stockCategory={selection.category}
        onStockCategoryChange={changeStockCategory}
        onStockGroupChange={setStockGroup}
      />

      <View style={{ flex: 1, overflow: "hidden" }}>
        {/* The key replays the animation and resets the page number */}
        <HomeContent
          key={shown.category}
          stockCategory={shown.category}
          direction={shown.direction}
          sorting={sorting}
          onSortingChange={setSorting}
        />
      </View>
    </RootView>
  );
}

type HomeContentProps = {
  stockCategory: StockCategory;
  direction: 1 | -1;
  sorting: ActionSortState | null;
  onSortingChange: (next: ActionSortState | null) => void;
};

// memo: skips re-rendering while only the tabs are changing
const HomeContent = memo(function HomeContent({
  stockCategory,
  direction,
  sorting,
  onSortingChange,
}: HomeContentProps) {
  const [t] = useTranslation();
  const { isSmallWidth } = useBreakpoint();
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useFetchQuery("/api/actions", "get", {
    query: {
      stock_category: stockCategory,
      isCorrected: false,
      page,
      ...(sorting ? { [`order[${sorting.order_by}]`]: sorting.sort } : {}),
    },
  });

  useEffect(() => {
    if (error) console.error(error.message);
  }, [error]);

  const changeSorting = (next: ActionSortState | null) => {
    onSortingChange(next);
    setPage(1);
  };

  const totalPages = Math.ceil((data?.["totalItems"] ?? 0) / PAGE_SIZE);
  const params = { stockCategory };

  return (
    <Animated.View
      style={{ flex: 1 }}
      entering={(direction === 1 ? FadeInRight : FadeInLeft).duration(200)}
    >
      <View className="gap-1 mb-4 sm:gap-2 sm:flex-row sm:space-y-0">
        <Link href={{ pathname: "/home/view_stocks", params }} asChild>
          <Button icon={Package} variant="outline">
            {capitalizeFirst(t("stocks.viewStocks"))}
          </Button>
        </Link>
        <Link href={{ pathname: "/home/manage_error_menu", params }} asChild>
          <Button icon={ServerCrash} variant="outline">
            {capitalizeFirst(t("manageErrors"))}
          </Button>
        </Link>
        <Link href={{ pathname: "/home/pallet_sheets", params }} asChild>
          <Button icon={Forklift} variant="outline">
            {capitalizeFirst(t("managePalletSheets"))}
          </Button>
        </Link>
      </View>

      <View className="flex-1">
        <Row className="flex-none justify-between">
          <Text variant="h3">{capitalizeFirst(t("actions.actionTable"))}</Text>
          <Row gap={8}>
            <Link href={{ pathname: "/home/actions/new", params }} asChild>
              <Button
                icon={Plus}
                variant="outline"
                accessibilityLabel={capitalizeFirst(t("actions.newActions"))}
              >
                {!isSmallWidth && capitalizeFirst(t("actions.newActions"))}
              </Button>
            </Link>
            <Link href={{ pathname: "/home/actions", params }} asChild>
              <Button
                icon={ChevronRight}
                variant="outline"
                accessibilityLabel={capitalizeFirst(t("common.viewDetails"))}
              >
                {!isSmallWidth && capitalizeFirst(t("common.viewDetails"))}
              </Button>
            </Link>
          </Row>
        </Row>

        <ActionTable
          className="z-0"
          data={data?.["member"] ?? NO_ACTIONS}
          sorting={sorting}
          onSortingChange={changeSorting}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          isLoading={isLoading}
        />
      </View>
    </Animated.View>
  );
});
