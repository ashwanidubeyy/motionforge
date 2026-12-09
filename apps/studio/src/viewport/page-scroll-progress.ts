export function readPageScrollProgress(): number {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return 0;
  }
  const scrollElement = document.documentElement;
  const maxScroll =
    scrollElement.scrollHeight - window.innerHeight;
  if (maxScroll <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, window.scrollY / maxScroll));
}