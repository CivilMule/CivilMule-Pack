export function getAppBasePrefix(): string {
  const viteBase = import.meta.env.BASE_URL;
  if (viteBase && viteBase !== '/' && viteBase !== './') {
    return viteBase.endsWith('/') ? viteBase.slice(0, -1) : viteBase;
  }

  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    if (pathname === '/pack' || pathname.startsWith('/pack/')) {
      return '/pack';
    }
  }

  return '';
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getAppBasePrefix()}${normalized}`;
}

export function assetUrl(relativePath: string): string {
  const cleaned = relativePath.replace(/^\.?\//, '');
  return `${getAppBasePrefix()}/${cleaned}`;
}

export function isSafeHttpUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
