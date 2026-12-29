import { useEffect, useState } from "react";
import { SecureStorage } from "~/lib/classes/SecureStorage";

// Reads the roles in the JWT, for display only. The API enforces access.
function hasAdminRole(jwt: string): boolean {
  const part = jwt.split(".")[1];
  if (!part) return false;

  const payload = part.replace(/-/g, "+").replace(/_/g, "/");
  const { roles } = JSON.parse(atob(payload));
  return Array.isArray(roles) && roles.includes("ROLE_ADMIN");
}

// null while loading
export function useIsAdmin(isAuthenticated: boolean | null) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (isAuthenticated === null) return;

    SecureStorage.get("userSession")
      .then((session) =>
        setIsAdmin(!!session?.jwt && hasAdminRole(session.jwt)),
      )
      .catch(() => setIsAdmin(false));
  }, [isAuthenticated]);

  return isAdmin;
}
