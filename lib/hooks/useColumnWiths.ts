import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

export function useColumnWidths<T>({ columns }: { columns: ColumnDef<T>[] }) {
  const { width } = useWindowDimensions();

  return useMemo(() => {
    const count = columns.length;
    return new Array(count).fill(0).map(() => Math.max(140, width / count));
  }, [width, columns]);
}
