export function cld(url: string | null | undefined, width?: number): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/upload/');
  if (!prefix || !rest) return url;
  if (rest.startsWith('f_auto') || rest.startsWith('q_auto')) {
    return url;
  }
  const transforms = width ? `f_auto,q_auto,w_${width}` : 'f_auto,q_auto';
  return `${prefix}/upload/${transforms}/${rest}`;
}
