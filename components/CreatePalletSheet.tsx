import * as Print from "expo-print";
import { AlertCircle, Printer } from "lucide-react-native";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Platform, View } from "react-native";
import QrCode from "react-native-qrcode-svg";
import { ViewProps } from "react-native-svg/lib/typescript/fabric/utils";
import Row from "~/components/layout/Row";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { useFetchMutation } from "~/lib/hooks/useFetchMutation";
import { capitalizeFirst, cn } from "~/lib/utils";
import { Card } from "./ui/card";
import { Text } from "./ui/text";

type PalletSheetData =
  | {
      product_code: string;
      origin: string | undefined;
      client: string | undefined;
      product_name: string;
      batch_number: string;
      expire_at: string;
      quantity: number | undefined;
    }
  | undefined;

type StockCategory = "PF_G" | "PF_M" | "MP_F" | "MP_C" | "MP_S" | "EMB";

function CreatePalletSheet({
  stockCategory,
  data,
  className,
  ...props
}: { stockCategory: StockCategory; data: PalletSheetData } & ViewProps) {
  const [t] = useTranslation();

  const qrRef = useRef<any>(null);
  const [qrCodeValue, setQrCodeValue] = useState<number | undefined>(undefined);
  const [emitAlert, setEmitAlert] = useState(false);

  const { mutate: createNewQR, isPending } = useFetchMutation(
    "/api/qr_codes",
    "post",
  );

  const [isDataSet, setIsDataSet] = useState(false);
  const [hadData, setHadData] = useState(!!data);

  // Reset the QR panel when the parent clears the data (same behavior as the old effect)
  if (!!data !== hadData) {
    setHadData(!!data);
    if (!data) setIsDataSet(false);
  }
  const verifyDataIsCorrect = (data: any) => {
    //Type guard
    return (
      typeof data?.product_code === "string" &&
      typeof data?.client === "string" &&
      typeof data?.origin === "string" &&
      typeof data?.batch_number === "string" &&
      typeof data?.expire_at === "string" &&
      typeof data?.quantity === "number" &&
      typeof data?.product_name === "string"
    );
  };
  const handleNewQRCreation = () => {
    createNewQR(
      {
        body: {
          stock_category: stockCategory,
          product_code: data?.product_code ?? "",
          batch_number: data?.batch_number ?? "",
          quantity: data?.quantity,
          expire_at: data?.expire_at ?? "",
        },
      },
      {
        onSuccess: (response) => {
          const id = (response as any)?.id;
          console.log(id);
          setQrCodeValue(id);
        },
        onError: (error) => {
          console.log(error.message);
        },
      },
    );
  };

  const getQRBase64 = () =>
    new Promise<string>((resolve) => {
      qrRef.current?.toDataURL((b64: string) => resolve(b64));
    });

  const makePdf = async () => {
    const qrBase64 = await getQRBase64();

    //Adapt font size with lentgh of the product name
    const maxLength = 22;
    let fontSizeContent = 35;
    if ((data?.product_name.length ?? 0) > maxLength) {
      fontSizeContent -=
        Math.floor(data?.product_name.length ?? 0 / 2) - maxLength;
    }
    const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Tableau Etiquette</title>
  <style>
    @page {size : A4 landscape; margin: 12mm 10mm;}
    body {
      font-family: Arial, sans-serif;
      margin: 10px;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      height : 100%;
      position : relative;
    }
    td {
      border: 2px solid black;
      padding: 12px;
      vertical-align: middle;
      position : relative
    }
    .label {
      font-weight: bold;
      font-size : 20pt;
      width: 150px;
      height:50px;
      text-transform: uppercase;
      text-align : center;
    }
    .content {
      font-size : 40pt;
      text-align : center;
      overflow-wrap : break-word;
      white-space : normal;
    }
    .productName {
      font-size : ${fontSizeContent}pt;
      text-align : center;
      overflow-wrap : break-word;
      white-space : normal;
    }
    .center {
      text-align: center;
      width : 50px;
    }
    .qr-container {
      width: 100px;
      height: 100px;
      text-align: center;
      vertical-align: middle;
    }
    .qr-container img {
      max-width: 100%;
      height:auto;
    }
  </style>
</head>
<body>
  <table>
    <tr>
      <td class="label">${capitalizeFirst(t("addPalletSheet.productCode"))}</td>
      <td colspan="2" class="content">${escapeHtml(data?.product_code ?? "")}</td>
      <td rowspan="2" class="qr-container">
        <img src="data:image/png;base64,${qrBase64}" alt="QR Code" >
      </td>
    </tr>
    <tr>
      <td class="label">${t("addPalletSheet.origin")}</td>
      <td colspan="2" class="content">${escapeHtml(data?.origin ?? "")}</td>
    </tr>
    <tr>
      <td class="label">${t("addPalletSheet.client")}</td>
      <td colspan="3" class="content">${escapeHtml(data?.client ?? "")}</td>
    </tr>
    <tr>
      <td class="label">${t("addPalletSheet.product")}</td>
      <td colspan="3" class="productName">${escapeHtml(data?.product_name ?? "")}</td>
    </tr>
    <tr>
      <td class="label">${t("addPalletSheet.batchNumber")}</td>
      <td colspan="3" class="content">${escapeHtml(data?.batch_number ?? "")}</td>
    </tr>
    <tr>
      <td class="label">${t("addPalletSheet.expireAt")}</td>
      <td colspan="3" class="content">${escapeHtml(data?.expire_at ?? "")}</td>
    </tr>
    <tr>
      <td class="label" rowspan="2">${t("addPalletSheet.quantity")}</td>
      <td class="center">UV</td>
      <td colspan="2"></td>
    </tr>
    <tr>
      <td class="center">UV</td>
      <td colspan="2"></td>
    </tr>
  </table>
</body>
</html>`;

    //Directly print generated PDF file.
    if (Platform.OS !== "web") {
      await Print.printAsync({ html, orientation: "landscape" });
    } else {
      type VfsFonts = { [file: string]: string };

      function resolveVfs(): VfsFonts {
        const mod = pdfFonts as any;
        return (
          mod.pdfMake?.vfs ?? mod.default?.pdfMake?.vfs ?? mod.default ?? mod
        );
      }
      pdfMake.vfs = resolveVfs();
      console.log(Object.keys((pdfFonts as any).default ?? {}).slice(0, 5));

      pdfMake
        .createPdf({
          content: [
            {
              table: {
                widths: [150, 50, "*", 100], // colonnes : label, product code/origin, product name/origin, QR
                body: [
                  // Ligne 1 : Code produit + product code + origin + QR
                  [
                    {
                      text: capitalizeFirst(
                        t("addPalletSheet.productCode"),
                      ).toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.product_code ?? "").toUpperCase(),
                      fontSize: 35,
                      alignment: "center",
                      colSpan: 2,
                    },
                    {},
                    {
                      image: `data:image/png;base64,${qrBase64}`,
                      width: 100,
                      height: 100,
                      alignment: "center",
                      rowSpan: 2,
                    },
                  ],
                  [
                    {
                      text: t("addPalletSheet.origin").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.origin ?? "").toUpperCase(),
                      fontSize: 35,
                      alignment: "center",
                      colSpan: 2,
                    },
                    {},
                    {},
                  ],
                  // Ligne 2 : Client
                  [
                    {
                      text: t("addPalletSheet.client").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.client ?? "").toUpperCase(),
                      fontSize: 35,
                      alignment: "center",
                      colSpan: 3,
                    },
                    {},
                    {},
                  ],
                  // Ligne 3 : Product
                  [
                    {
                      text: t("addPalletSheet.product").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.product_name ?? "").toUpperCase(),
                      fontSize: fontSizeContent,
                      alignment: "center",
                      colSpan: 3,
                    },
                    {},
                    {},
                  ],
                  // Ligne 4 : Lot Number
                  [
                    {
                      text: t("addPalletSheet.batchNumber").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.batch_number ?? "").toUpperCase(),
                      fontSize: 35,
                      alignment: "center",
                      colSpan: 3,
                    },
                    {},
                    {},
                  ],
                  // Ligne 5 : Expiration Date
                  [
                    {
                      text: t("addPalletSheet.expireAt").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                    },
                    {
                      text: escapeHtml(data?.expire_at ?? "").toUpperCase(),
                      fontSize: 35,
                      alignment: "center",
                      colSpan: 3,
                    },
                    {},
                    {},
                  ],
                  // Ligne 6 & 7 : Quantity UV
                  [
                    {
                      text: t("addPalletSheet.quantity").toUpperCase(),
                      fontSize: 20,
                      bold: true,
                      alignment: "center",
                      rowSpan: 2,
                    },
                    { text: "UV", alignment: "center" },
                    { text: "", colSpan: 2, alignment: "center" },
                    {},
                  ],
                  [
                    {}, // cellule rowspan
                    { text: "UV", alignment: "center" },
                    { text: "", colSpan: 2, alignment: "center" },
                    {},
                  ],
                ],
              },
              layout: {
                hLineWidth: () => 2,
                vLineWidth: () => 2,
                hLineColor: () => "black",
                vLineColor: () => "black",
                paddingLeft: () => 12,
                paddingRight: () => 12,
                paddingTop: () => 12,
                paddingBottom: () => 12,
              },
            },
          ],
          pageSize: "A4",
          pageOrientation: "landscape",
        })
        .download("Feuille_Pallette.pdf");
    }
  };
  return (
    <View className={cn("content-center", className)}>
      <View className={cn("items-center", isDataSet ? "hidden" : "flex")}>
        {/* <Button
          onPress={() => {
            if (verifyDataIsCorrect(data)) {
              setEmitAlert(false);
              setIsDataSet(true);
              handleNewQRCreation();
            } else {
              setEmitAlert(true);
            }
          }}
        >
          {capitalizeFirst(t("addPalletSheet.create_qr_code"))}
        </Button> */}

        <Button
          className="flex-1"
          onPress={() => {
            if (verifyDataIsCorrect(data)) {
              setEmitAlert(false);
              setIsDataSet(true);
              handleNewQRCreation();
            } else {
              setEmitAlert(true);
            }
          }}
          disabled={isPending}
        >
          {isPending ? (
            <>
              <ActivityIndicator color={"#000"} />
              <Text>{capitalizeFirst(t("common.loading"))}</Text>
            </>
          ) : (
            <Text>{capitalizeFirst(t("addPalletSheet.createQrCode"))}</Text>
          )}
        </Button>
        <Alert
          icon={AlertCircle}
          className={cn(
            "text-destructive text-xs mt-1",
            emitAlert ? "flex" : "hidden",
          )}
        >
          <AlertTitle className="text-destructive text-xl mt-1">
            {capitalizeFirst(t("addPalletSheet.alertUnableToCreateQr"))}
          </AlertTitle>
          <AlertDescription className="text-destructive text-xs mt-1">
            {capitalizeFirst(t("addPalletSheet.alertFieldMissing"))}
          </AlertDescription>
        </Alert>
      </View>
      <Row
        className={cn("items-center", isDataSet ? "justify-center" : "hidden")}
        gap={20}
      >
        <Card className="p-2">
          <QrCode
            getRef={(c) => (qrRef.current = c)}
            value={qrCodeValue?.toString()}
          />
        </Card>
        <Button className="" onPress={makePdf} icon={Printer}>
          {capitalizeFirst(t("addPalletSheet.createSheet"))}
        </Button>
      </Row>
    </View>
  );
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export { CreatePalletSheet };
