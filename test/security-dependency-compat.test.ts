import { execFileSync } from "node:child_process"
import * as fs from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

const projectRequire = createRequire(join(process.cwd(), "package.json"))
const eslintRequire = createRequire(projectRequire.resolve("eslint"))
const workboxRequire = createRequire(projectRequire.resolve("workbox-build"))
const nitroRequire = createRequire(projectRequire.resolve("nitropack/package.json"))
const listhenRequire = createRequire(nitroRequire.resolve("listhen"))
const eslintConfigRequire = createRequire(projectRequire.resolve("@ourongxing/eslint-config"))
const vueCompilerRequire = createRequire(eslintConfigRequire.resolve("@vue/compiler-sfc"))
const routerRequire = createRequire(projectRequire.resolve("@tanstack/react-router"))
const routerCoreRequire = createRequire(routerRequire.resolve("@tanstack/router-core"))
const minimatch = eslintRequire("minimatch")
const glob = workboxRequire("glob")
const forge = listhenRequire("node-forge")
const vueShared = vueCompilerRequire("@vue/shared")
const seroval = routerCoreRequire("seroval")
const { XMLParser } = projectRequire("fast-xml-parser")

describe("patched security dependencies used by existing build tools", () => {
  let fixture: string

  beforeAll(() => {
    fixture = fs.mkdtempSync(join(tmpdir(), "newsnow-glob-"))
    fs.mkdirSync(join(fixture, "nested"))
    fs.writeFileSync(join(fixture, "a.ts"), "")
    fs.writeFileSync(join(fixture, "b.js"), "")
    fs.writeFileSync(join(fixture, "nested", "c.ts"), "")
  })

  afterAll(() => {
    fs.unlinkSync(join(fixture, "nested", "c.ts"))
    fs.unlinkSync(join(fixture, "a.ts"))
    fs.unlinkSync(join(fixture, "b.js"))
    fs.rmdirSync(join(fixture, "nested"))
    fs.rmdirSync(fixture)
  })

  it("keeps legacy callable minimatch and modern named exports compatible", () => {
    expect(minimatch("src/page.tsx", "src/*.{ts,tsx}")).toBe(true)
    expect(minimatch.filter("**/*.ts")("src/page.ts")).toBe(true)
    expect(minimatch.defaults({ nocase: true })("PAGE.TS", "*.ts")).toBe(true)
    expect(minimatch.minimatch("src/page.js", "**/*.ts")).toBe(false)
    expect(new minimatch.Minimatch("**/!(*.test).ts").match("src/page.ts")).toBe(true)
  })

  it("bounds amplified glob-pattern preprocessing in a separate process", () => {
    const output = execFileSync(process.execPath, [
      "--max-old-space-size=128",
      "-e",
      "const {Minimatch}=require(process.argv[1]); new Minimatch('a/'+'**/../'.repeat(24)+'z',{optimizationLevel:2}); process.stdout.write('bounded')",
      eslintRequire.resolve("minimatch"),
    ], { timeout: 4000, encoding: "utf8" })
    expect(output).toBe("bounded")
  })

  it("keeps sync and async glob APIs, brace expansion and ignores working", async () => {
    expect(glob.globSync("**/*.{ts,js}", { cwd: fixture, nodir: true }).sort()).toEqual(["a.ts", "b.js", join("nested", "c.ts")])
    expect(await glob.glob("**/*.ts", { cwd: fixture, nodir: true, ignore: ["nested/**"] })).toEqual(["a.ts"])
  })

  it("rejects an aborted traversal without reading directories", async () => {
    const readdir = vi.fn(fs.readdir)
    const readdirAsync = vi.fn(fs.promises.readdir)
    const reason = new Error("Traversal cancelled")
    await expect(glob.glob("**/*", {
      cwd: fixture,
      signal: AbortSignal.abort(reason),
      fs: { ...fs, readdir, promises: { ...fs.promises, readdir: readdirAsync } },
    })).rejects.toBe(reason)
    await new Promise<void>(resolve => setImmediate(resolve))
    expect(readdir).not.toHaveBeenCalled()
    expect(readdirAsync).not.toHaveBeenCalled()
  })

  it("bounds malformed PEM decoding in a separate process", () => {
    const output = execFileSync(process.execPath, [
      "--max-old-space-size=128",
      "-e",
      "const f=require(process.argv[1]); try{f.pem.decode('-----BEGIN '+'A'.repeat(50000))}catch{} process.stdout.write('bounded')",
      listhenRequire.resolve("node-forge"),
    ], { timeout: 4000, encoding: "utf8" })
    expect(output).toBe("bounded")
  })

  it("keeps certificate tooling RSA signing and PEM round trips working", () => {
    const keys = forge.pki.rsa.generateKeyPair({ bits: 2048, e: 0x10001 })
    const digest = forge.md.sha256.create().update("NewsNow security check")
    const signature = keys.privateKey.sign(digest)
    expect(keys.publicKey.verify(digest.digest().bytes(), signature)).toBe(true)
    expect(forge.pki.publicKeyFromPem(forge.pki.publicKeyToPem(keys.publicKey)).n.equals(keys.publicKey.n)).toBe(true)
  })

  it("rejects unsupported RSA private-key versions in ASN.1 and PEM", () => {
    const key = forge.pki.rsa.generateKeyPair({ bits: 2048, e: 0x10001 }).privateKey
    const encoded = forge.pki.privateKeyToAsn1(key)
    encoded.value[0].value = "\x01"
    expect(() => forge.pki.privateKeyFromAsn1(encoded)).toThrow(/two-prime/)
    const pem = forge.pem.encode({ type: "RSA PRIVATE KEY", body: forge.asn1.toDer(encoded).getBytes() })
    expect(() => forge.pki.privateKeyFromPem(pem)).toThrow(/two-prime/)
  })

  it("does not poison Vue's SSR attribute checks with inherited object names", () => {
    expect(vueShared.isSSRSafeAttrName("hasOwnProperty")).toBe(true)
    expect(vueShared.isSSRSafeAttrName("title")).toBe(true)
    expect(vueShared.isSSRSafeAttrName("__proto__")).toBe(true)
    expect(vueShared.isSSRSafeAttrName("data-source")).toBe(true)
    expect(vueShared.isSSRSafeAttrName("bad name")).toBe(false)
    expect(vueShared.camelize("feed-voyage")).toBe("feedVoyage")
    expect(vueShared.hyphenate("feedVoyage")).toBe("feed-voyage")
  })

  it("deserializes errors without generating call stacks and preserves structured data", () => {
    const item = new TypeError("source unavailable")
    delete item.stack
    const aggregate = new AggregateError([item], "feed errors")
    delete aggregate.stack
    const original = { errors: aggregate, labels: new Map([["source", "cnn"]]), date: new Date("2026-11-28T00:00:00Z") } as Record<string, any>
    original.self = original
    const previousLimit = Error.stackTraceLimit
    const results = [seroval.fromJSON(seroval.toJSON(original)), seroval.fromCrossJSON(seroval.toCrossJSON(original), { refs: new Map() })]
    for (const result of results) {
      expect(result.self).toBe(result)
      expect(result.errors).toBeInstanceOf(AggregateError)
      expect(result.errors.errors[0]).toBeInstanceOf(TypeError)
      expect(result.errors.errors[0].message).toBe("source unavailable")
      expect(result.errors.stack).not.toMatch(/\n\s+at /)
      expect(result.errors.errors[0].stack).not.toMatch(/\n\s+at /)
      expect(result.labels.get("source")).toBe("cnn")
      expect(result.date.toISOString()).toBe("2026-11-28T00:00:00.000Z")
    }
    expect(Error.stackTraceLimit).toBe(previousLimit)
  })

  it("bounds malformed XML stop-node scans and preserves valid stop-node content", () => {
    const output = execFileSync(process.execPath, [
      "--max-old-space-size=128",
      "-e",
      "const {XMLParser}=require(process.argv[1]);const p=new XMLParser({stopNodes:['stop']});let rejected=false;try{p.parse('<stop>'+'<a '.repeat(100000))}catch{rejected=true}if(!rejected)throw Error('Malformed XML accepted');process.stdout.write('bounded')",
      projectRequire.resolve("fast-xml-parser"),
    ], { timeout: 4000, encoding: "utf8" })
    expect(output).toBe("bounded")
    expect(new XMLParser({ stopNodes: ["stop"] }).parse("<stop><b>source</b></stop>")).toEqual({ stop: "<b>source</b>" })
  })
})
