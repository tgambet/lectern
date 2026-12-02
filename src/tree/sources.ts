/**
 * Source files Lectern reads as text when a folder shows all files (ADR 0016):
 * the language label of each known extension or file name. Labels are the
 * ones fenced code uses, so the highlighter resolves them the same way;
 * `"text"` is read without colors. Anything not listed is not read as text
 * (it may be binary): it opens as a file.
 */
import { basename, extname } from "../fs/path.ts";

const byExtension: Record<string, string> = {
  // Languages with a grammar (src/highlight/languages.ts).
  ".c": "c",
  ".h": "c",
  ".cc": "cpp",
  ".cpp": "cpp",
  ".cxx": "cpp",
  ".hh": "cpp",
  ".hpp": "cpp",
  ".hxx": "cpp",
  ".cs": "csharp",
  ".css": "css",
  ".dart": "dart",
  ".diff": "diff",
  ".patch": "diff",
  ".ex": "elixir",
  ".exs": "elixir",
  ".go": "go",
  ".graphql": "graphql",
  ".gql": "graphql",
  ".hcl": "hcl",
  ".tf": "hcl",
  ".tfvars": "hcl",
  ".ini": "ini",
  ".cfg": "ini",
  ".conf": "ini",
  ".properties": "ini",
  ".java": "java",
  ".js": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".json": "json",
  ".jsonc": "jsonc",
  ".json5": "jsonc",
  ".jsx": "jsx",
  ".kt": "kotlin",
  ".kts": "kotlin",
  ".lua": "lua",
  ".mk": "make",
  ".mdx": "markdown",
  ".php": "php",
  ".ps1": "powershell",
  ".psm1": "powershell",
  ".proto": "proto",
  ".py": "python",
  ".pyi": "python",
  ".rb": "ruby",
  ".rake": "ruby",
  ".rs": "rust",
  ".scss": "scss",
  ".sh": "shellscript",
  ".bash": "shellscript",
  ".zsh": "shellscript",
  ".sql": "sql",
  ".swift": "swift",
  ".toml": "toml",
  ".tsx": "tsx",
  ".ts": "typescript",
  ".mts": "typescript",
  ".cts": "typescript",
  ".vue": "vue",
  ".xml": "xml",
  ".xsd": "xml",
  ".xsl": "xml",
  ".plist": "xml",
  ".csproj": "xml",
  ".yaml": "yaml",
  ".yml": "yaml",
  // Text without a grammar: shown with line numbers, no colors.
  ".adoc": "text",
  ".bat": "text",
  ".cmd": "text",
  ".csv": "text",
  ".el": "text",
  ".erl": "text",
  ".fs": "text",
  ".gradle": "text",
  ".groovy": "text",
  ".hs": "text",
  ".less": "text",
  ".lock": "text",
  ".log": "text",
  ".m": "text",
  ".ml": "text",
  ".nix": "text",
  ".pl": "text",
  ".r": "text",
  ".rst": "text",
  ".sass": "text",
  ".scala": "text",
  ".svelte": "text",
  ".tex": "text",
  ".tsv": "text",
  ".zig": "text",
};

/** Lower-cased file names without (or regardless of) an extension. */
const byName: Record<string, string> = {
  makefile: "make",
  gnumakefile: "make",
  dockerfile: "docker",
  containerfile: "docker",
  gemfile: "ruby",
  rakefile: "ruby",
  vagrantfile: "ruby",
  justfile: "make",
  license: "text",
  licence: "text",
  copying: "text",
  notice: "text",
  authors: "text",
  contributors: "text",
  changelog: "text",
  codeowners: "text",
  procfile: "text",
};

/** The language of a source file, `"text"` for plain text, null when it is not read as text. */
export function sourceLanguage(path: string): string | null {
  const name = basename(path).toLowerCase();
  const named = byName[name];
  if (named) return named;
  // `Dockerfile.dev`, `api.Dockerfile`
  if (name.startsWith("dockerfile.") || name.endsWith(".dockerfile")) return "docker";
  return byExtension[extname(path)] ?? null;
}

/** Every label `sourceLanguage` can return, for tests. */
export function sourceLabels(): Set<string> {
  return new Set([...Object.values(byExtension), ...Object.values(byName), "docker"]);
}
