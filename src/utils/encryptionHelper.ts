const ALGORITHM = "AES-GCM";
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const ITERATIONS = 100000;

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCodePoint.apply(
      null,
      Array.from(bytes.subarray(i, i + chunkSize))
    );
  }
  return globalThis.btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.codePointAt(i) ?? 0;
  }
  return bytes;
}

async function deriveKey(secret: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const secretKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    secretKey,
    { name: ALGORITHM, length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptPayload<T>(
  payload: T,
  secret: string
): Promise<string> {
  if (!secret?.trim()) {
    throw new Error("Encryption secret is missing");
  }

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  

  const key = await deriveKey(secret.trim(), new Uint8Array(salt.buffer));
  

  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv: iv },
    key,
    plaintext
  );


  return `${uint8ArrayToBase64(salt)}.${uint8ArrayToBase64(iv)}.${uint8ArrayToBase64(new Uint8Array(encrypted))}`;
}

export async function decryptPayload<T>(
  encryptedPayload: string,
  secret: string
): Promise<T | null> {
  if (!secret?.trim()) {
    throw new Error("Decryption secret is missing");
  }

  const parts = encryptedPayload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format. Expected salt.iv.data");
  }

  const [saltPart, ivPart, dataPart] = parts;

  try {
    const salt = base64ToUint8Array(saltPart);
    const iv = base64ToUint8Array(ivPart);
    const encryptedBytes = base64ToUint8Array(dataPart);

    const key = await deriveKey(secret.trim(), salt);

    const decrypted = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv: iv as BufferSource },
      key,
       encryptedBytes as BufferSource,
    );

    const decryptedText = new TextDecoder().decode(decrypted);
    return JSON.parse(decryptedText) as T;

  } catch (error) {

    console.error("Decryption or parsing failed:", error);
    return null; 
  }
}