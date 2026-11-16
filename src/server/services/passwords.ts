import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

let activeHashOperations = 0;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  if (activeHashOperations >= 2) {
    throw new Error("Password verification is busy.");
  }

  activeHashOperations += 1;

  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      {
        N: 32768,
        r: 8,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      },
      (error, key) => {
        activeHashOperations -= 1;

        if (error) {
          reject(error);
        } else {
          resolve(key);
        }
      },
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 256) {
    throw new Error("Passwords must contain 12–256 characters.");
  }

  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);

  return `scrypt-v1$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string | null,
): Promise<boolean> {
  if (password.length > 256) {
    return false;
  }

  const match = storedHash?.match(
    /^scrypt-v1\$([a-f0-9]{32})\$([a-f0-9]{128})$/,
  );

  // Do comparable hashing work even when the account has no usable hash.
  const salt = match
    ? Buffer.from(match[1], "hex")
    : Buffer.alloc(16);

  const expected = match
    ? Buffer.from(match[2], "hex")
    : Buffer.alloc(64);

  const actual = await deriveKey(password, salt);

  return timingSafeEqual(actual, expected) && Boolean(match);
}