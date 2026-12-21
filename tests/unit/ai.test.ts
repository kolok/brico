import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import {
  ProviderConfigError,
  PROVIDER_TYPES,
  SUGGESTED_MODELS,
  createLanguageModel,
  providerRequirements,
} from "@/lib/ai/registry";
import { historyForModel } from "@/lib/ai/prompt";
import type { AIProvider } from "@/generated/prisma/client";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const KEY = randomBytes(32).toString("base64");

describe("crypto", () => {
  it("round-trips a secret with a random IV", () => {
    const a = encryptSecret("sk-secret-value", KEY);
    const b = encryptSecret("sk-secret-value", KEY);
    expect(a).not.toBe(b);
    expect(a).not.toContain("sk-secret");
    expect(decryptSecret(a, KEY)).toBe("sk-secret-value");
  });

  it("fails with another key or a tampered payload", () => {
    const payload = encryptSecret("secret", KEY);
    expect(() => decryptSecret(payload, randomBytes(32).toString("base64"))).toThrow();
    const [v, iv, tag, data] = payload.split(":");
    const tampered = [
      v,
      iv,
      tag,
      Buffer.from("x" + Buffer.from(data, "base64").toString()).toString("base64"),
    ].join(":");
    expect(() => decryptSecret(tampered, KEY)).toThrow();
    expect(() => decryptSecret("garbage", KEY)).toThrow();
  });

  it("rejects keys of the wrong size", () => {
    expect(() => encryptSecret("x", Buffer.from("short").toString("base64"))).toThrow(/32 bytes/);
  });

  it("masks secrets", () => {
    expect(maskSecret("sk-ant-1234567890abcd")).toBe("sk-…abcd");
    expect(maskSecret("short")).toBe("••••");
  });
});

describe("registry", () => {
  it("suggests models for every provider type", () => {
    for (const type of PROVIDER_TYPES) expect(SUGGESTED_MODELS[type].length).toBeGreaterThan(0);
  });

  it("builds a model for each provider type", () => {
    for (const type of PROVIDER_TYPES) {
      const req = providerRequirements(type);
      const model = createLanguageModel(
        {
          type,
          apiKey: req.apiKey ? "test-key" : null,
          baseUrl: req.baseUrl ? "http://localhost:11434/v1" : null,
        },
        SUGGESTED_MODELS[type][0],
      );
      expect(typeof model === "object" && model.modelId).toBe(SUGGESTED_MODELS[type][0]);
    }
  });

  it("validates the configuration", () => {
    const err = (fn: () => unknown) => {
      try {
        fn();
      } catch (e) {
        return e instanceof ProviderConfigError ? e.code : "other";
      }
      return null;
    };
    expect(err(() => createLanguageModel({ type: "ANTHROPIC" }, "m"))).toBe("missing_api_key");
    expect(err(() => createLanguageModel({ type: "OPENAI_COMPATIBLE" }, "m"))).toBe(
      "missing_base_url",
    );
    expect(err(() => createLanguageModel({ type: "OPENAI", apiKey: "k" }, " "))).toBe(
      "missing_model",
    );
    expect(
      err(() => createLanguageModel({ type: "OPENAI_COMPATIBLE", baseUrl: "http://x/v1" }, "m")),
    ).toBeNull();
  });
});

describe("toProviderDTO", () => {
  it("never exposes the API key", async () => {
    vi.stubEnv("ENCRYPTION_KEY", KEY);
    const { toProviderDTO } = await import("@/lib/ai/providers");
    const provider: AIProvider = {
      id: "p1",
      organizationId: "o1",
      name: "Claude",
      type: "ANTHROPIC",
      apiKeyEncrypted: encryptSecret("sk-ant-very-secret-key-wxyz", KEY),
      baseUrl: null,
      models: ["m1"],
      defaultModel: "m1",
      enabled: true,
      isDefault: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const dto = toProviderDTO(provider);
    const json = JSON.stringify(dto);
    expect(json).not.toContain("very-secret");
    expect(json).not.toContain(provider.apiKeyEncrypted!);
    expect(dto).toMatchObject({ hasApiKey: true, apiKeyHint: "sk-…wxyz" });
    expect(toProviderDTO({ ...provider, apiKeyEncrypted: null })).toMatchObject({
      hasApiKey: false,
      apiKeyHint: null,
    });
    vi.unstubAllEnvs();
  });
});

describe("historyForModel", () => {
  it("drops errors and the unanswered question before them", () => {
    expect(
      historyForModel([
        { role: "USER", content: "q1" },
        { role: "ASSISTANT", content: "a1" },
        { role: "USER", content: "q2" },
        { role: "ERROR", content: "boom" },
        { role: "USER", content: "q3" },
      ]),
    ).toEqual([
      { role: "user", content: "q1" },
      { role: "assistant", content: "a1" },
      { role: "user", content: "q3" },
    ]);
  });
});
