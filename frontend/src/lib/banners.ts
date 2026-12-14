export function getBannerCtaLabel(linkUrl?: string | null): string | null {
  const trimmed = linkUrl?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/category/')) return 'Browse Category';
  if (trimmed.startsWith('/product/')) return 'View Details';
  return 'Explore Products';
}
