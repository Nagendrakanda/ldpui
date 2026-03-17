import { decryptPayload, encryptPayload } from "@/utils/encryptionHelper";
import { TextDecoder, TextEncoder } from "node:util";

beforeAll(() => {
  Object.defineProperty(globalThis, "TextEncoder", { value: TextEncoder });
  Object.defineProperty(globalThis, "TextDecoder", { value: TextDecoder });
  if (!(globalThis as any).crypto?.subtle) {
    Object.defineProperty(globalThis, "crypto", {
      value: require("node:crypto").webcrypto,
    });
  }
});

describe("encryptionHelper", () => {
  it("encrypts and decrypts payload round-trip", async () => {
    const payload = { name: "Alice", count: 7, ok: true };
    const secret = "very-secret";

    const encrypted = await encryptPayload(payload, secret);
    expect(encrypted.split(".")).toHaveLength(3);

    const decrypted = await decryptPayload<typeof payload>(encrypted, secret);
    expect(decrypted).toEqual(payload);
  });

  it("throws when encrypt secret is missing", async () => {
    await expect(encryptPayload({ a: 1 }, "   ")).rejects.toThrow(
      "Encryption secret is missing",
    );
  });

  it("throws when decrypt secret is missing", async () => {
    await expect(decryptPayload("a.b.c", "")).rejects.toThrow(
      "Decryption secret is missing",
    );
  });

  it("throws for invalid encrypted payload format", async () => {
    await expect(decryptPayload("invalid-format", "secret")).rejects.toThrow(
      "Invalid encrypted payload format. Expected salt.iv.data",
    );
  });

  it("returns null and logs when decryption fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    const payload = await encryptPayload({ a: 1 }, "secret-one");

    const decrypted = await decryptPayload(payload, "secret-two");

    expect(decrypted).toBeNull();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
