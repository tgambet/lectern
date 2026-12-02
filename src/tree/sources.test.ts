import { describe, expect, it } from "vite-plus/test";
import { grammarFor } from "../highlight/languages.ts";
import { sourceLabels, sourceLanguage } from "./sources.ts";

describe("source files", () => {
  it("names the language from the extension, any case", () => {
    expect(sourceLanguage("src/main.ts")).toBe("typescript");
    expect(sourceLanguage("lib/Parser.JAVA")).toBe("java");
    expect(sourceLanguage("include/a.hpp")).toBe("cpp");
    expect(sourceLanguage("ci/deploy.sh")).toBe("shellscript");
    expect(sourceLanguage("pnpm-lock.yaml")).toBe("yaml");
  });

  it("knows files by name, with or without a suffix", () => {
    expect(sourceLanguage("Makefile")).toBe("make");
    expect(sourceLanguage("docker/Dockerfile")).toBe("docker");
    expect(sourceLanguage("Dockerfile.dev")).toBe("docker");
    expect(sourceLanguage("api.dockerfile")).toBe("docker");
    expect(sourceLanguage("LICENSE")).toBe("text");
  });

  it("reads known text formats without colors", () => {
    expect(sourceLanguage("data/rows.csv")).toBe("text");
    expect(sourceLanguage("docs/index.rst")).toBe("text");
  });

  it("leaves binary and unknown files alone", () => {
    for (const path of ["logo.png", "app.wasm", "font.woff2", "archive.zip", "README", "a.bin"]) {
      expect(sourceLanguage(path)).toBeNull();
    }
  });

  it("uses labels the highlighter resolves, or text", () => {
    for (const label of sourceLabels()) {
      if (label !== "text") expect(grammarFor(label), label).not.toBeNull();
    }
  });
});
