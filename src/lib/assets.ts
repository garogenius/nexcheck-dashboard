const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '')

export function assetUrl(path: string): string {
  if (!path.startsWith('/')) return path
  return `${BASE_PATH}${path}`
}
