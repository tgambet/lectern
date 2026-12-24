/**
 * Folders the reader leaves out of the search (ADR 0017): a list of
 * root-relative paths, each standing for everything below it. The list never
 * holds a folder and one of its own sub-folders.
 */

const isInside = (path: string, folder: string) => path === folder || path.startsWith(`${folder}/`);

/** The excluded folder that `path` is, or is in; null when it is searched. */
export function excludedBy(path: string, excluded: readonly string[]): string | null {
  return excluded.find((folder) => isInside(path, folder)) ?? null;
}

export function excludeFolder(excluded: readonly string[], path: string): string[] {
  if (excludedBy(path, excluded) !== null) return [...excluded];
  return [...excluded.filter((folder) => !isInside(folder, path)), path].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function includeFolder(excluded: readonly string[], path: string): string[] {
  return excluded.filter((folder) => folder !== path);
}
