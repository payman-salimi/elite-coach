import { describe, expect, it } from "vitest";
import { bearerToken, supabaseVerifier } from "../src/auth.js";

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (header: object) => `${b64(header)}.${b64({ sub: "x" })}.c2ln`;

describe("auth", () => {
  it("reads a bearer token", () => {
    expect(bearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(bearerToken("bearer abc")).toBe("abc");
    expect(bearerToken("Basic abc")).toBeNull();
    expect(bearerToken(undefined)).toBeNull();
  });

  it("refuses tokens that aren't JWTs or use another algorithm, without calling Supabase", async () => {
    // An unreachable address: any call to Supabase would fail slowly, not return null at once.
    const verify = supabaseVerifier("https://127.0.0.1:1", "key", { asymmetricOnly: true });
    expect(await verify("not-a-token")).toBeNull();
    expect(await verify(jwt({ alg: "none" }))).toBeNull();
    expect(await verify(jwt({ alg: "HS256" }))).toBeNull();
  });
});
