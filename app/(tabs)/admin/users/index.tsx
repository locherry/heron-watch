import { Row } from "@tanstack/react-table";
import { Link, useRouter } from "expo-router";
import { Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { UserRead, UsersSortState } from "~/@types/user";
import { Alert } from "~/components/alert/Alert";
import Header from "~/components/Header";
import RootView from "~/components/layout/RootView";
import { UserTable } from "~/components/table/UserTable";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { useBreakpoint } from "~/lib/hooks/useBreakpoint";
import { useFetchMutation } from "~/lib/hooks/useFetchMutation";
import { useFetchQuery } from "~/lib/hooks/useFetchQuery";
import { capitalizeFirst } from "~/lib/utils";

export default function App() {
  const [t] = useTranslation();
  const router = useRouter();
  const { isSmallWidth } = useBreakpoint();
  const [sorting, setSorting] = useState<UsersSortState | null>(null); // State for sorting order and criteria
  const [page, setPage] = useState(1);

  // Reset page in the handler that changes sorting, not in an effect
  const changeSorting = (next: UsersSortState | null) => {
    setSorting(next);
    setPage(1);
  };

  const { data, isLoading, isError, refetch } = useFetchQuery(
    "/api/users",
    "get",
    {
      query: {
        page,
        ...(sorting ? { [`order[${sorting.order_by}]`]: sorting.sort } : {}),
      },
    },
  );

  const { mutate: deleteUser } = useFetchMutation("/api/users/{id}", "delete", {
    onSuccess: () => refetch(),
  });

  const totalItems = data?.["totalItems"] ?? 0;
  const totalPages = Math.ceil(totalItems / 10);

  if (isError) {
    return <Text>Error loading users</Text>;
  }

  const handleDelete = (row: Row<UserRead>) => {
    const id = row.original.id;
    Alert.alert(t("Please confirm"), t("user.confirmDelete"), [
      {
        text: t("common.cancel"),
        onPress: () => {},
        style: "cancel",
      },
      {
        text: t("common.OK"),
        onPress: () =>
          id && deleteUser({ params: { path: { id: id.toString() } } }),
      },
    ]);
  };

  return (
    <RootView>
      <Header title={capitalizeFirst(t("common.users"))}>
        <Link href={"/admin/users/new"} asChild>
          <Button
            className="ml-auto"
            variant="outline"
            icon={Plus}
            onPress={() => console.log("Add User")}
          >
            {!isSmallWidth && <Text>{capitalizeFirst(t("user.addUser"))}</Text>}
          </Button>
        </Link>
      </Header>

      <UserTable
        className="z-0"
        data={data?.["member"] ?? []}
        sorting={sorting}
        onSortingChange={changeSorting}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        editEnabled={true}
        onEdit={(row) =>
          router.push({
            pathname: "/admin/users/edit",
            params: { editUserId: row.original.id },
          })
        }
        onDelete={handleDelete}
        isLoading={isLoading}
      />
    </RootView>
  );
}
