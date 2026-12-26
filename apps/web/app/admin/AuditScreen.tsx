import { useState } from "react";
import { useTranslations } from "use-intl";
import type { components } from "../api/schema";
import { AuditList } from "./AuditList.tsx";
import { Loaded, Section } from "./Section.tsx";
import { useAdmin } from "./use-admin.ts";
import { getAudit, useAdminData } from "./use-admin-data.ts";

type AuditPage = components["schemas"]["AdminAuditPage"];

/** `/admin/audit`: every action, newest first, 50 at a time. */
export function AuditScreen() {
  const t = useTranslations("admin.home.audit");
  return (
    <Section name="audit">
      <Loaded from={useAdminData(getAudit)} error={t("error")}>
        {(first) => <Pages first={first} />}
      </Loaded>
    </Section>
  );
}

function Pages({ first }: { first: AuditPage }) {
  const { adminFetch, client } = useAdmin();
  const [page, setPage] = useState(first);
  const [more, setMore] = useState<"idle" | "loading" | "failed">("idle");

  function loadMore() {
    const before = page.next;
    if (!before) return;
    setMore("loading");
    adminFetch(() => client.GET("/v1/admin/audit", { params: { query: { before } } })).then(
      ({ data }) => {
        if (data) setPage((now) => ({ ...data, entries: [...now.entries, ...data.entries] }));
        setMore("idle");
      },
      () => setMore("failed"),
    );
  }

  return (
    <AuditList
      entries={page.entries}
      hasMore={page.next !== null}
      loadingMore={more === "loading"}
      moreFailed={more === "failed"}
      onMore={loadMore}
    />
  );
}
