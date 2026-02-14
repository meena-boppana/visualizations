function stripBase(pathname: string, base: string): string {
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  if (!normalizedBase || normalizedBase === '/') {
    return pathname;
  }

  return pathname.startsWith(normalizedBase)
    ? pathname.slice(normalizedBase.length) || '/'
    : pathname;
}

export function detectVisualizationSlug(pathname: string, base: string): string | null {
  const relativePath = stripBase(pathname, base);
  const normalized = relativePath.endsWith('/') ? relativePath : `${relativePath}/`;
  const match = normalized.match(/^\/viz\/([^/]+)\/$/);
  if (!match) {
    return null;
  }

  const slug = match[1];
  return slug ? decodeURIComponent(slug) : null;
}
