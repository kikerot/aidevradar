import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isAllowedContentLanguage,
  normalizeContentLanguageTag,
  resolveVideoLanguage,
} from "@/lib/youtube/language";

describe("normalizeContentLanguageTag", () => {
  it("normalizes BCP-47 primary tags", () => {
    assert.equal(normalizeContentLanguageTag("en-US"), "en");
    assert.equal(normalizeContentLanguageTag("es-419"), "es");
    assert.equal(normalizeContentLanguageTag("ES-ES"), "es");
  });

  it("returns null for empty or invalid", () => {
    assert.equal(normalizeContentLanguageTag(""), null);
    assert.equal(normalizeContentLanguageTag(null), null);
    assert.equal(normalizeContentLanguageTag("123"), null);
  });
});

describe("isAllowedContentLanguage", () => {
  it("allows only en and es", () => {
    assert.equal(isAllowedContentLanguage("en"), true);
    assert.equal(isAllowedContentLanguage("es"), true);
    assert.equal(isAllowedContentLanguage("pt"), false);
    assert.equal(isAllowedContentLanguage("ja"), false);
  });
});

describe("resolveVideoLanguage", () => {
  it("allows API en/es", () => {
    assert.deepEqual(
      resolveVideoLanguage({ defaultAudioLanguage: "en-US", title: "x" }),
      { language: "en", allowed: true, reason: "api" },
    );
    assert.deepEqual(
      resolveVideoLanguage({ defaultLanguage: "es", title: "x" }),
      { language: "es", allowed: true, reason: "api" },
    );
  });

  it("rejects API other languages", () => {
    const r = resolveVideoLanguage({ defaultAudioLanguage: "ja", title: "Hello" });
    assert.equal(r.allowed, false);
    assert.equal(r.reason, "api_other");
  });

  it("rejects non-Latin script when API tag missing", () => {
    const r = resolveVideoLanguage({
      title: "Claude Code 使い方 完全ガイド",
      description: "日本語のチュートリアル",
    });
    assert.equal(r.allowed, false);
    assert.equal(r.reason, "script");
  });

  it("rejects strong Portuguese markers", () => {
    const r = resolveVideoLanguage({
      title: "Como fazer um tutorial de IA",
      description: "Você não vai acreditar, muito obrigado e olá a todos",
    });
    assert.equal(r.allowed, false);
    assert.equal(r.reason, "markers");
  });

  it("detects Spanish Latin markers as es", () => {
    const r = resolveVideoLanguage({
      title: "Cómo aprender Cursor: guía para desarrolladores",
      description: "Hoy vamos a ver además inteligencia artificial en español",
    });
    assert.equal(r.allowed, true);
    assert.equal(r.language, "es");
    assert.equal(r.reason, "latin_es");
  });

  it("defaults Latin without strong markers to en", () => {
    const r = resolveVideoLanguage({
      title: "How to use Claude Code with MCP servers",
      description: "A practical walkthrough for developers building agents",
    });
    assert.equal(r.allowed, true);
    assert.equal(r.language, "en");
    assert.equal(r.reason, "latin_en");
  });
});
