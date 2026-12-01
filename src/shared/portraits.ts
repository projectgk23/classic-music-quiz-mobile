import portraitManifestData from '../data/portraitManifest.json';

export interface PortraitManifestEntry {
  file: string;
  mime: string;
  source?: string;
}

const PORTRAIT_MANIFEST = portraitManifestData as Record<string, PortraitManifestEntry>;

/**
 * Resolves the bundled local portrait URL for a composer, or null if not bundled.
 */
export function resolvePortraitUrl(composerJa: string): string | null {
  const entry = PORTRAIT_MANIFEST[composerJa.trim()];
  if (!entry || !entry.file) return null;
  return `./portraits/${encodeURIComponent(entry.file)}`;
}
