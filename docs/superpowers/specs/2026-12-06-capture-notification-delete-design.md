# Delete from the capture notification: design

Date: 2026-12-06. Status: approved by the founder.

## Intent

The notification of an automatic capture ("Anoté −12,50 € en Mercadona · Supermercado, ¿bien?")
has **Bien** and **Cambiar**. Sometimes a detected payment should not count (a charge that was
reversed, a test, a payment that is not the person's). Today the only way to remove it is to open
the app and delete it. A third button, **Eliminar**, removes it from the notification itself.

## Goals

- A third action, "Eliminar", on every capture notification, on Android and iOS.
- It works like "Bien": without opening the app, offline (applied once there is a network), and
  on encrypted accounts through the phone's vault, which then syncs.
- A mistaken tap is recoverable: the notification turns into "Quitado: −12,50 € en Mercadona"
  with **Deshacer**, and stays until the person swipes it away (no timer).
- "Deshacer" restores the movement (still "por revisar") and puts the original notification back,
  with its three buttons.

## Non-goals

- Deleting several at once from the group's summary notification.
- Any change to the web or the review screen.
- A trash screen in the app.

## Anti-goals

- A tap that loses data with no way back.
- A delete that silently fails offline.

## Constraints

- Deletes are soft (as in the app and the MCP); restore is the existing restore path.
- Encrypted-only features: the vault path is the one that matters; the plain API path follows
  what "Bien" does there, if it still has one.
- Persistent names (action ids, WorkManager names, queue keys) are new, never renamed later.
- Copy in es, en, it, pt, like the other notices. "Quitado" is the word the app already uses.

## Approaches

- **A. Delete at once, notification offers Deshacer (chosen).** Fast, and a mistake is one tap
  away from undone; the same safety net the app gives with its "Deshacer" snackbar.
- B. Delete with no undo. Simplest, but a mistaken tap loses the movement.
- C. The button opens the app with a confirm dialog. Safest, but it loses the point: not having
  to open the app.

## Left to the builder

- How the queue carries deletes and restores (a list beside `confirms`, mirroring it).
- Icons, the order of the buttons (Bien, Cambiar, Eliminar), and the exact copy in en/it/pt.
- What happens when the movement was already confirmed or changed elsewhere before the tap
  (sensible default: delete still applies; a restore of something gone is a no-op).
