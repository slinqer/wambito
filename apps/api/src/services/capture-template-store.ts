import { captureTemplates, type Db } from "@wambito/db";
import { and, desc, eq, sql } from "@wambito/db/orm";
import { type TemplateKind, templateMatches } from "./capture-templates.ts";

export interface StoredTemplate {
  pattern: string;
  kind: TemplateKind;
}

const used = { uses: sql`${captureTemplates.uses} + 1`, lastUsedAt: sql`now()` };

/** The stored template of [packageName] that reads the masked [notice], so the AI is not asked again. */
export async function knownTemplate(
  db: Db,
  packageName: string,
  notice: string,
): Promise<StoredTemplate | null> {
  const rows = await db
    .select()
    .from(captureTemplates)
    .where(and(eq(captureTemplates.package, packageName), eq(captureTemplates.status, "active")))
    .orderBy(desc(sql`length(${captureTemplates.pattern})`));
  const found = rows.find((row) => templateMatches(row.pattern, notice));
  if (!found) return null;
  await db.update(captureTemplates).set(used).where(eq(captureTemplates.id, found.id));
  return { pattern: found.pattern, kind: found.kind };
}

/** Keeps a checked template; false when an admin pulled this very one. */
export async function keepTemplate(db: Db, packageName: string, template: StoredTemplate) {
  const kept = await db
    .insert(captureTemplates)
    .values({ package: packageName, pattern: template.pattern, kind: template.kind })
    .onConflictDoUpdate({
      target: [captureTemplates.package, captureTemplates.pattern, captureTemplates.kind],
      set: used,
      setWhere: eq(captureTemplates.status, "active"),
    })
    .returning({ id: captureTemplates.id });
  return kept.length > 0;
}

/** What phones must forget. */
export const pulledTemplates = (db: Db) =>
  db
    .select({
      package: captureTemplates.package,
      pattern: captureTemplates.pattern,
      kind: captureTemplates.kind,
    })
    .from(captureTemplates)
    .where(eq(captureTemplates.status, "pulled"));
