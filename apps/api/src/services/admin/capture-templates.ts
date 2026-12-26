import type { Db } from "@wambito/db";
import { captureTemplates } from "@wambito/db";
import { desc, eq } from "@wambito/db/orm";
import { ApiError } from "../../http/problem.ts";
import type { ActionContext } from "./actions.ts";
import { recordAudit } from "./audit.ts";

/** Newest first. shortcut: the newest 500, no pages; add a cursor when a server nears that. */
export async function listCaptureTemplates(db: Db) {
  const rows = await db
    .select()
    .from(captureTemplates)
    .orderBy(desc(captureTemplates.createdAt), desc(captureTemplates.id))
    .limit(500);
  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt.toISOString(),
  }));
}

/** Takes a template back (`pulled`: no phone gets it again, and the ones that have it drop it) or restores it. */
export async function setCaptureTemplateStatus(
  ctx: Pick<ActionContext, "db" | "adminId" | "reason">,
  id: string,
  status: "active" | "pulled",
) {
  await ctx.db.transaction(async (tx) => {
    const [row] = await tx
      .update(captureTemplates)
      .set({ status })
      .where(eq(captureTemplates.id, id))
      .returning({ package: captureTemplates.package });
    if (!row) throw new ApiError(404, "not_found", "No such template");
    await recordAudit(tx, {
      adminUserId: ctx.adminId,
      action: status === "pulled" ? "capture_template.pull" : "capture_template.restore",
      reason: ctx.reason,
      detail: { templateId: id, package: row.package },
    });
  });
}
