import { createRoute, z } from "@hono/zod-openapi";
import type { AppDeps } from "../deps.ts";
import { clientIp } from "../http/client-ip.ts";
import { IpWindowLimit } from "../http/ip-limit.ts";
import { jsonBody, jsonResponse, problems } from "../http/openapi.ts";
import { ApiError } from "../http/problem.ts";
import { router } from "../http/router.ts";
import { captureAiOf } from "../services/capture-ai.ts";
import {
  maskedProblem,
  TEMPLATE_KINDS,
  templateMatches,
  templateProblem,
} from "../services/capture-templates.ts";

const DAY = 24 * 60 * 60 * 1000;

/** Calls that reach the AI, per client address and per account, in memory (spec §6.2). */
export const LEARN_LIMITS = {
  ip: { max: 60, windowMs: DAY },
  account: { max: 30, windowMs: DAY },
};

const LearnCaptureTemplate = z
  .object({
    package: z.string().regex(/^[a-zA-Z0-9._]{1,200}$/),
    text: z.string().min(1).max(2000),
  })
  .openapi("LearnCaptureTemplate");

const CaptureTemplate = z
  .object({ pattern: z.string(), kind: z.enum(TEMPLATE_KINDS) })
  .openapi("CaptureTemplate");

export function captureTemplateRoutes(deps: AppDeps) {
  const app = router();
  const ai = deps.captureAi ?? captureAiOf(deps.config);
  const perIp = new IpWindowLimit(LEARN_LIMITS.ip);
  const perAccount = new IpWindowLimit(LEARN_LIMITS.account);
  const everyone = new IpWindowLimit({ max: deps.config.CAPTURE_AI_DAILY_CAP, windowMs: DAY });

  app.openapi(
    createRoute({
      method: "post",
      path: "/v1/capture-templates/learn",
      operationId: "learnCaptureTemplate",
      description:
        "Writes a template for one notice of a bank or wallet app the phone cannot read yet, after the person agreed to send it. `text` is the notice masked on the phone (title and text joined by a line break; every word that held a digit is `#`). The text is never stored or logged. Demo: nothing is stored yet.",
      request: { body: jsonBody(LearnCaptureTemplate) },
      responses: {
        200: jsonResponse(CaptureTemplate, "A template that passed the check and matches `text`"),
        ...problems(422, 429, 502, 503),
      },
    }),
    async (c) => {
      const { text } = c.req.valid("json");
      const unmasked = maskedProblem(text);
      if (unmasked)
        throw new ApiError(422, "not_masked", `The notice must be masked: it has ${unmasked}`);
      if (!ai) throw new ApiError(503, "learning_unavailable", "This server cannot learn notices");
      const now = Date.now();
      if (
        perIp.hit(clientIp(c.req.raw.headers, deps.config), now) ||
        perAccount.hit(c.get("user").id, now) ||
        everyone.hit(null, now)
      ) {
        throw new ApiError(429, "too_many_requests", "Too many notices to learn; try again later");
      }
      let answer: unknown;
      try {
        answer = await ai(text);
      } catch {
        throw new ApiError(502, "learning_failed", "The AI did not answer");
      }
      // An answer is untrusted: someone else may have written part of the notice (§6.3).
      const parsed = CaptureTemplate.safeParse(answer);
      if (
        !parsed.success ||
        templateProblem(parsed.data.pattern, parsed.data.kind) !== null ||
        !templateMatches(parsed.data.pattern, text)
      ) {
        // 422, not 502: asking again about this notice would not help; the phone rests it 24 h.
        throw new ApiError(422, "no_template", "No usable template for this notice");
      }
      return c.json(parsed.data, 200);
    },
  );

  return app;
}
