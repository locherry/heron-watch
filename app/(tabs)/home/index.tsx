/**
 * Readme please
 *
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
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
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

type StockCategory = (typeof constants.stockCategories)[number];

export default function Home() {
  const [t] = useTranslation();
  const { isSmallWidth } = useBreakpoint();

  const [stockGroup, setStockGroup] = useState<
    (typeof constants.stockGroups)[number]
  >(constants.stockGroups[0]);
  const [stockCategory, setStockCategory] = useState<StockCategory>(
    constants.stockCategories[0],
  );

  const [sorting, setSorting] = useState<ActionSortState | null>(null);
  const [page, setPage] = useState(1);

  // Reset page in the handlers that change filters, not in an effect
  const changeStockCategory = (category: StockCategory) => {
    setStockCategory(category);
    setPage(1);
  };

  const changeSorting = (next: ActionSortState | null) => {
    setSorting(next);
    setPage(1);
  };

  const { data, isLoading, isError, error } = useFetchQuery(
    "/api/actions",
    "get",
    {
      query: {
        stock_category: stockCategory,
        isCorrected: false, // Fetch only non-corrected actions
        page,
        ...(sorting ? { [`order[${sorting.order_by}]`]: sorting.sort } : {}),
      },
    },
  );

  const totalItems = data?.["totalItems"] ?? 0;
  const totalPages = Math.ceil(totalItems / 10);

  if (isError) {
    console.error(error.message);
  }

  return (
    <RootView disableInsets={{ left: true }}>
      {/* Tabs */}
      <ToggleStock
        stockGroup={stockGroup}
        stockCategory={stockCategory}
        onStockCategoryChange={changeStockCategory}
        onStockGroupChange={setStockGroup}
      />
      {/* Buttons */}
      <View className="gap-1 mb-4 sm:gap-2 sm:flex-row sm:space-y-0">
        <Link
          href={{
            pathname: "/home/view_stocks",
            params: { stockCategory: stockCategory },
          }}
          asChild
        >
          <Button icon={Package} variant="outline">
            {capitalizeFirst(t("stocks.viewStocks"))}
          </Button>
        </Link>
        <Link
          href={{
            pathname: "/home/manage_error_menu",
            params: { stockCategory: stockCategory },
          }}
          asChild
        >
          <Button icon={ServerCrash} variant="outline">
            {capitalizeFirst(t("manageErrors"))}
          </Button>
        </Link>
        <Link
          href={{
            pathname: "/home/pallet_sheets",
            params: { stockCategory: stockCategory },
          }}
          asChild
        >
          <Button icon={Forklift} variant="outline">
            {capitalizeFirst(t("managePalletSheets"))}
          </Button>
        </Link>
      </View>

      {/* Action History */}
      <View className="flex-1">
        <Row className="flex-none justify-between">
          <Text variant="h3">{capitalizeFirst(t("actions.actionTable"))}</Text>
          <Row gap={8}>
            <Link
              href={{
                pathname: "/home/actions/new",
                params: { stockCategory: stockCategory },
              }}
              asChild
            >
              <Button icon={Plus} variant="outline">
                {!isSmallWidth && capitalizeFirst(t("actions.newActions"))}
              </Button>
            </Link>
            <Link
              href={{
                pathname: "/home/actions",
                params: { stockCategory: stockCategory },
              }}
              asChild
            >
              <Button icon={ChevronRight} variant="outline">
                {!isSmallWidth && capitalizeFirst(t("common.viewDetails"))}
              </Button>
            </Link>
          </Row>
        </Row>

        <ActionTable
          className="z-0"
          data={data?.["member"] ?? []}
          sorting={sorting}
          onSortingChange={changeSorting}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          isLoading={isLoading}
        />
      </View>
    </RootView>
  );
}
