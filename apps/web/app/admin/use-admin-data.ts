import { useCallback, useEffect, useState } from "react";
import type { ApiClient } from "../api/client.ts";
import { useAdmin } from "./use-admin.ts";

export type AdminData<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: T };

/**
 * One admin GET for a section, through `adminFetch` (so a stale passkey verification parks it),
 * and `retry` to ask again. `call` must keep its identity between renders: declare it outside the
 * component.
 */
export function useAdminData<T>(call: (client: ApiClient) => Promise<{ data?: T | undefined }>): {
  state: AdminData<T>;
  retry(): void;
} {
  const { adminFetch, client } = useAdmin();
  const [state, setState] = useState<AdminData<T>>({ status: "loading" });
  const load = useCallback(() => {
    adminFetch(() => call(client)).then(
      ({ data }) => setState(data === undefined ? { status: "error" } : { status: "ready", data }),
      () => setState({ status: "error" }),
    );
  }, [adminFetch, client, call]);
  useEffect(load, [load]);
  const retry = () => {
    setState({ status: "loading" });
    load();
  };
  return { state, retry };
}

export const getMetrics = (client: ApiClient) => client.GET("/v1/admin/metrics");
export const getAudit = (client: ApiClient) => client.GET("/v1/admin/audit");
export const getTemplates = (client: ApiClient) => client.GET("/v1/admin/capture-templates");
export const getServer = (client: ApiClient) => client.GET("/v1/admin/server");
export const getMe = (client: ApiClient) => client.GET("/v1/me");
