/**
 * Typings for the Scala.js-compiled shared domain module (main.js).
 * Source of truth: /shared (Scala, cross-compiled JVM + JS).
 * Regenerate main.js with: sbt sharedJS/fullLinkJS
 * The interop boundary is JSON strings.
 */

/** card JSON → PreviewInfo JSON */
export function computePreview(cardJson: string): string
/** cards array JSON → {"visualIds": string[], "nonVisualIds": string[]} */
export function partitionByPreview(cardsJson: string): string
/** save input JSON → {"valid": boolean, "reason": string | null} */
export function validateCardForSave(inputJson: string): string
