/**
 * Natural ordering for criterion public ids ("1.2" < "1.10" < "10.1", "CRI-2" < "CRI-10").
 * Numeric chunks compare numerically, everything else alphanumerically.
 */
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function naturalCompare(a: string, b: string): number {
  return collator.compare(a ?? "", b ?? "");
}

export function naturalSortBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  return [...items].sort((x, y) => naturalCompare(key(x), key(y)));
}
