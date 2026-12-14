import slugify from 'slugify';

export async function generateUniqueSlug(
  name: string,
  exists: (slug: string) => Promise<boolean>
): Promise<string> {
  const base =
    slugify(name, {
      lower: true,
      strict: true,
      trim: true,
    }) || 'item';

  let candidate = base;
  let counter = 2;

  while (await exists(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return candidate;
}
