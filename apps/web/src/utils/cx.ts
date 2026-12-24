export type ClassValue = string | false | null | undefined

/**
 * Joins conditional class names without adding a runtime dependency.
 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ')
}
