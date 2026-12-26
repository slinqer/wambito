import type { IconName } from "../ui/icon-shapes.ts";

/** The panel's sections (spec 2026-12-07 §6.7) in the navigation's order, by group. */
export const SECTION_GROUPS = [
  {
    group: "general",
    sections: [
      { key: "home", to: "/admin", icon: "home" },
      { key: "activity", to: "/admin/activity", icon: "chart" },
    ],
  },
  { group: "people", sections: [{ key: "accounts", to: "/admin/accounts", icon: "user" }] },
  {
    group: "capture",
    sections: [{ key: "templates", to: "/admin/templates", icon: "bell" }],
  },
  {
    group: "log",
    sections: [
      { key: "audit", to: "/admin/audit", icon: "clock" },
      { key: "server", to: "/admin/server", icon: "server" },
    ],
  },
] as const satisfies readonly {
  group: string;
  sections: readonly { key: string; to: string; icon: IconName }[];
}[];

export type SectionKey = (typeof SECTION_GROUPS)[number]["sections"][number]["key"];

/** The section a path belongs to; an account's page (`/admin/users/:id`) is under Cuentas. */
export function sectionOf(pathname: string): SectionKey {
  const segment = pathname.split("/")[2] ?? "";
  if (segment === "users") return "accounts";
  const all = SECTION_GROUPS.flatMap(({ sections }) => [...sections]);
  return all.find(({ to }) => to === `/admin/${segment}`)?.key ?? "home";
}
