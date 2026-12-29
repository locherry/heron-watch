import { useLocalSearchParams } from "expo-router";
import {
  ArrowBigRightDash,
  MessageCircleWarning,
  Pencil,
  Trash,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  useWindowDimensions,
  View,
} from "react-native";
import Header from "~/components/Header";
import RootView from "~/components/layout/RootView";
import Row from "~/components/layout/Row";
import QrScannerButton from "~/components/QrScannerButton";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { useFetchMutation } from "~/lib/hooks/useFetchMutation";
import { useFetchQuery } from "~/lib/hooks/useFetchQuery";
import { useFormatDate } from "~/lib/hooks/useFormatDate";
import { capitalizeFirst, cn } from "~/lib/utils";

interface SheetRowProps {
  label: string;
  classNameText?: string;
  value?: string | number;
  editable?: boolean;
  placeholder?: string | number;
  onChangeText?: (text: string) => void;
  rowNameWidth: number;
  rowsHeight: number;
  bordersEnabled?: boolean;
  isLoading?: boolean;
}

function SheetRow({
  label,
  value,
  editable = false,
  placeholder,
  onChangeText,
  rowNameWidth,
  bordersEnabled = true,
  isLoading = false,
  classNameText = "",
}: SheetRowProps) {
  return (
    <Row
      className={cn(bordersEnabled && "border-b-2 border-[hsl(var(--border))]")}
    >
      <Text
        className="p-2 border-r-[2px] border-[hsl(var(--border))] text-center text-[30px] flex justify-center items-center"
        style={{ width: rowNameWidth }}
      >
        {label.toUpperCase()}
      </Text>
      <View className="flex-1 p-2">
        {editable ? (
          <Input
            className="font-extrabold text-[30px] text-center flex-1"
            placeholder={placeholder?.toString()}
            value={value?.toString()}
            onChangeText={onChangeText}
            style={[
              { fontSize: 30, lineHeight: 36, paddingVertical: 0 }, // <- ensure text matches Text component
            ]}
          />
        ) : isLoading ? (
          <ActivityIndicator size="small" color="hsl(var(--primary))" />
        ) : (
          <Text
            className={cn(
              "font-extrabold text-[30px] text-center flex-1",
              classNameText,
            )}
          >
            {value ?? ""}
          </Text>
        )}
      </View>
    </Row>
  );
}

export default function EditPalletSheet() {
  const [t] = useTranslation();
  const formatDate = useFormatDate();

  const { mutate: modifyQrData } = useFetchMutation(
    "/api/qr_codes/{id}",
    "patch",
  );
  const { mutate: deleteQrData } = useFetchMutation(
    "/api/qr_codes/{id}",
    "delete",
  );

  const rawParams = useLocalSearchParams(); //We take params from url that have been used to go to this page
  const { stockCategory = "PF_G", alreadySetQrId = undefined } = rawParams as {
    stockCategory?: "PF_G" | "PF_M";
    alreadySetQrId?: number | undefined;
  };
  const { height, width } = useWindowDimensions();
  const { rowNameWidth, rowsHeight } = {
    rowNameWidth: Math.round(width / 5),
    rowsHeight: Math.round(height / 12),
  };

  // The only state: which sheet is selected, and what the user typed.
  // Everything else is derived from the queries below.
  const [qrId, setQrId] = useState<undefined | number>(alreadySetQrId);
  const [quantityOverride, setQuantityOverride] = useState<string | null>(null);
  const [isQuantityInputInvalid, setIsQuantityInputInvalid] = useState(false);

  const { data: palletCompleteData = [], isLoading: isNewDataLoading = false } =
    useFetchQuery(
      "/api/qr_codes/{id}",
      "get",
      {
        path: { id: (qrId ?? 0).toString() },
      },
      undefined,
      qrId ? true : false,
    );

  // A sheet is loaded once the query returns an object (not the [] default)
  const isDataFetched =
    !!palletCompleteData && !Array.isArray(palletCompleteData);
  const completeData: any = isDataFetched ? palletCompleteData : [];

  const { data: alreadyPlacedQuantity = null } = useFetchQuery(
    "/api/qr_codes",
    "get",
    {
      query: {
        stock_category: stockCategory,
        product_code: completeData?.product_code,
        batch_number: completeData?.batch_number,
      },
    },
    undefined,
    isDataFetched,
  );

  const {
    data: productStockQuantity = null,
    isLoading: productStockIsLoading,
  } = useFetchQuery(
    "/api/stock/current_stock",
    "get",
    {
      query: {
        stock_category: stockCategory,
        "product.product_code": completeData?.product_code,
        batch_number: completeData?.batch_number,
      } as any,
    },
    undefined,
    isDataFetched,
  );

  // Derived values, replacing the effects that used to copy them into state
  const stockData: any = productStockQuantity?.member?.[0] ?? [];

  const placedQuantity =
    alreadyPlacedQuantity != null
      ? (
          (alreadyPlacedQuantity.member ?? []) as { quantity?: number }[]
        ).reduce((sum, qr) => sum + (qr.quantity ?? 0), 0)
      : 0;

  // Before the user types, show the sheet's own quantity once it is loaded
  const defaultQuantity =
    alreadyPlacedQuantity != null
      ? (completeData?.quantity?.toString() ?? "")
      : "";
  const quantityInput = quantityOverride ?? defaultQuantity;

  // Clearing the selected sheet disables the queries and empties every derived value
  const resetSheet = () => {
    setQrId(undefined);
    setQuantityOverride(null);
  };

  const handleModifyData = () => {
    if (isDataFetched && quantityInput) {
      modifyQrData(
        {
          params: { path: { id: (qrId ?? 0).toString() } },
          body: { quantity: Number(quantityInput) },
        },
        {
          onError: (error) => {
            console.log(error.message);
          },
        },
      );
      resetSheet();
    } else if (!quantityInput) {
      setIsQuantityInputInvalid(true);
    }
  };

  const handleDeleteData = () => {
    if (isDataFetched) {
      deleteQrData(
        {
          params: { path: { id: (qrId ?? 0).toString() } },
        },
        {
          onSuccess: () => {
            console.log("Qr code successfully deleted");
          },
          onError: (error) => {
            console.log(error.message);
          },
        },
      );
      resetSheet();
    }
  };

  const remaining = (stockData?.quantity ?? 0) - placedQuantity;
  const projected = remaining - (Number(quantityInput || 0) - placedQuantity);

  return (
    <RootView disableInsets={{ left: true }} className="flex gap-y-[30]">
      <Header
        title={capitalizeFirst(
          t("modifyPalletSheet.modifyExistingPalletSheet"),
        )}
      ></Header>
      <FlatList
        focusable={false}
        data={[]} // empty, we're just using it for scroll container
        keyExtractor={(_, i) => i.toString()}
        renderItem={() => null}
        ListHeaderComponent={
          <>
            <Row>
              <Text className="text-2xl font-mono">
                {capitalizeFirst(t("addPalletSheet.remainsToBePlaced")) + " : "}
              </Text>
              {!Array.isArray(stockData) ? (
                productStockIsLoading || isNewDataLoading ? (
                  <ActivityIndicator size="small" color="hsl(var(--primary))" />
                ) : (
                  <Text
                    className={cn(
                      "text-xl",
                      remaining >= 0 ? "text-foreground" : "text-destructive",
                    )}
                  >
                    {Number.isFinite(remaining) ? remaining : "-"}
                  </Text>
                )
              ) : (
                <Text>
                  {capitalizeFirst(t("addPalletSheet.selectAProduct"))}
                </Text>
              )}
              {quantityInput !== "" && quantityInput !== undefined ? (
                <>
                  <Icon as={ArrowBigRightDash} size={30} />
                  <Text
                    className={cn(
                      "text-xl",
                      projected < 0 ? "text-destructive" : "text-foreground",
                    )}
                  >
                    {Number.isFinite(projected) ? projected : "-"}
                  </Text>
                </>
              ) : (
                <></>
              )}
            </Row>
            {/* PALLET SHEET DETAILS */}
            <View className="border-2 border-[hsl(var(--border))] rounded-xl">
              <SheetRow
                label={t("actions.productCode")}
                editable={false}
                value={completeData?.product_code ?? ""}
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                isLoading={isNewDataLoading}
              />
              <SheetRow
                label={t("addPalletSheet.origin")}
                editable={false}
                value="ORIGIN"
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                classNameText="text-gray-300"
              />
              <SheetRow
                label={t("addPalletSheet.client")}
                editable={false}
                value="CLIENT"
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                classNameText="text-gray-300"
              />
              <SheetRow
                editable={false}
                label={t("addPalletSheet.product")}
                value={completeData?.product?.product_name ?? ""}
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                isLoading={isNewDataLoading}
              />
              <SheetRow
                editable={false}
                label={t("addPalletSheet.batchNumber")}
                value={completeData?.batch_number ?? ""}
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                isLoading={isNewDataLoading}
              />
              <SheetRow
                editable={false}
                label={t("addPalletSheet.expireAt")}
                value={formatDate(completeData?.expire_at ?? "")}
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                isLoading={isNewDataLoading}
              />
              <SheetRow
                editable={isDataFetched}
                label={t("addPalletSheet.quantity")}
                value={quantityInput}
                placeholder={completeData?.quantity?.toString()}
                onChangeText={(text) => setQuantityOverride(text)}
                rowNameWidth={rowNameWidth}
                rowsHeight={rowsHeight}
                bordersEnabled={false} // last item so no borders
              />
            </View>
            <View className="items-center mt-4">
              {qrId ? (
                <>
                  <Row className="items-center justify-center" gap={20}>
                    <Button
                      className=""
                      icon={Pencil}
                      onPress={handleModifyData}
                    >
                      {capitalizeFirst(t("common.submitModifications"))}
                    </Button>
                    <Button icon={Trash} onPress={handleDeleteData}>
                      {capitalizeFirst(
                        t("modifyPalletSheet.deletePalletSheet"),
                      )}
                    </Button>
                  </Row>
                </>
              ) : (
                <QrScannerButton
                  onScan={(data) => {
                    setQrId(Number(data));
                  }}
                >
                  {capitalizeFirst(t("modifyPalletSheet.scanExistingSheet"))}
                </QrScannerButton>
              )}
            </View>
            {isQuantityInputInvalid ? (
              <Alert
                icon={MessageCircleWarning}
                className="text-destructive my-4"
              ></Alert>
            ) : null}
          </>
        }
      />
    </RootView>
  );
}
