# Dependency security updates — latest check 2026-12-01

## 2026-12-01: cross-spawn, flatted, pnpm, Seroval and glob

The screenshot's six findings cover four packages. The declared package
manager and installed pnpm dependency are both upgraded, and exact overrides
ensure the transitive packages resolve to the patched versions on every path.
A complete audit also found a glob advisory, addressed in the same update.

| Package | Previous version | Locked version | Official advisory |
| --- | --- | --- | --- |
| cross-spawn | 7.0.6 | 7.1.0 | [CVE-2026-137199 / GHSA-ghv9-86vm-4v8m](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-ghv9-86vm-4v8m) |
| flatted | 3.4.4 | 3.5.0 | [GHSA-362p-2g6x-jgj9](https://github.com/WebReflection/flatted/security/advisories/GHSA-362p-2g6x-jgj9), [GHSA-2pmx-fqfh-7m9p](https://github.com/WebReflection/flatted/security/advisories/GHSA-2pmx-fqfh-7m9p), [GHSA-rpvg-j7px-h4mj](https://github.com/WebReflection/flatted/security/advisories/GHSA-rpvg-j7px-h4mj) |
| pnpm | 11.28.1 | 11.28.5 | [GHSA-vhr2-359g-qgjm](https://github.com/pnpm/pnpm/security/advisories/GHSA-vhr2-359g-qgjm) |
| seroval | 1.8.2 | 1.8.3 | [GHSA-chjq-wh76-r4v4](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-chjq-wh76-r4v4) |
| glob | 14.0.2 | 14.0.6 | [CVE-2026-137196 / GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) |

The Windows command-spawning fix covers batch files outside node_modules/.bin,
including forwarded arguments, expansion of percent-delimited environment
variables and rejection of line breaks. flatted no longer uses a recursive
JSON.parse reviver and correctly handles a null reference. Seroval rejects
iterator factories under ordinary string keys, preventing attacker-created
thenables from hanging consumers. glob limits amplified ignore patterns.
pnpm verifies tarball URL binding inside variations resolutions.

The five exact releases were resolved from the official npm registry. No
unrelated major upgrade was made. Earlier overrides, all four compatibility
patches and dependency build approvals remain unchanged. pnpm added a narrow
release-age exception for the vendor-verified seroval@1.8.3 security release;
only that exact version is excluded, and global release-age and trust policies
were not disabled. No advisory is suppressed.

A frozen-lockfile install succeeds with pnpm 11.28.5 and Node.js 24. All 291
tests pass. Four additional regressions exercise actual Windows batch argument
round trips with harmless metacharacters, deeply nested JSON plus null/cyclic
values, rejected iterator factories under then/toJSON/toString/valueOf while
normal iterables still round-trip, and bounded amplified glob ignore patterns.
Both the full and production dependency audits report zero advisories as of
2026-12-01. These dated dependency checks do not certify the absence of all
possible vulnerabilities. Type checks, lint, the Node production build and the
production SEO/agent HTTP checks also pass. The running CNN API returns HTTP
200 with 30 items. This update does not change application UI or source logic.

Deploy package.json, pnpm-workspace.yaml, pnpm-lock.yaml and patches together.
Use pnpm 11.28.5 for installation as well as the existing Node 24 environment,
then trigger a fresh Hostinger deployment and repeat its security scan. A local
patch and GitHub push do not confirm that the hosted application was updated.

## 2026-11-28: Vue Shared, pnpm, Seroval, Forge and XML parser

The five findings in the latest screenshot are addressed with the following
exact versions. Earlier security overrides and all four compatibility patches
are preserved.

| Package | Previous version | Locked version | Upstream reference |
| --- | --- | --- | --- |
| @vue/shared | 3.5.13 | 3.5.46 | [GHSA-4vq7-jqv7-j374](https://github.com/vuejs/core/security/advisories/GHSA-4vq7-jqv7-j374) |
| pnpm | 10.34.5 dependency / 10.30.3 declared CLI | 11.28.1 for both | [GHSA-8phr-vrxr-cgqc](https://github.com/pnpm/pnpm/security/advisories/GHSA-8phr-vrxr-cgqc) |
| seroval | 1.6.11 | 1.8.2 | [GHSA-6q9x-xgwm-cfpg](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-6q9x-xgwm-cfpg) |
| node-forge | 1.4.3 | 1.4.4 | [GHSA-w73w-hhm4-q25p](https://github.com/digitalbazaar/forge/security/advisories/GHSA-w73w-hhm4-q25p) |
| fast-xml-parser | 5.11.1 | 5.12.1 | [CVE-2026-126066 / GHSA-474x-hrwr-fgx4](https://github.com/NaturalIntelligence/fast-xml-parser/security/advisories/GHSA-474x-hrwr-fgx4) |

The XML fix first shipped in 5.12.0; 5.12.1 is the current patch release used
here. The Vue dependency belongs to the ESLint Vue compiler toolchain, not the
React application. Seroval is used by TanStack Router; Forge comes through
Nitro/listhen. The pnpm dependency and the declared package-manager version
both needed updating to avoid retaining the vulnerable installer.

### pnpm 11 migration

pnpm 11 no longer reads the `pnpm` field in `package.json`. All overrides,
patchedDependencies and the previously allowed dependency build scripts now
live in `pnpm-workspace.yaml`; `allowBuilds` replaces `onlyBuiltDependencies`.
The previous Yarn-style `resolutions` are merged into the same override map.
No advisory is suppressed, and release-age or package trust protections are
not disabled. The existing patch contents and hashes are unchanged.

The manager rewrites peer-dependency references and deduplicates an optional
Babel 8 tree to the Babel 7 version already required by the existing override.
Other resolved package changes are the five targets and the XML parser's
updated transitive dependencies. The pnpm CLI and dependency are pinned to
11.28.1, rather than upgrading to an unrelated newer major version.

pnpm 11.28.1 requires Node.js >=22.13. This project declares that minimum and
uses Node.js 24 for validation. The Docker build and runtime images now use
Node.js 24; Docker installation also uses the frozen lockfile. These Dockerfile
changes do not mean a Docker image has been built or published in this session.

A frozen-lockfile installation succeeds using pnpm 11.28.1. All **283 tests**
pass, including regressions for inherited Vue attribute names, rejected RSA
private-key versions through ASN.1/PEM, Error/AggregateError deserialization
without generated call stacks, structured-data round trips, and bounded XML
stop-node parsing. The normal RSS/Atom feed tests also pass.

Type checks, lint, the Node production build and the expanded SEO/agent HTTP
checks pass. The running CNN API returns HTTP 200 with 30 items. No site UI,
source definitions, account behavior or agent capabilities were changed.

The complete and production-dependency audits both currently report **0
advisories**. Some newly published vendor advisories are not yet returned by
the registry audit endpoint; the exact versions were also checked against
each vendor's advisory. Audit counts are dated results, not a guarantee that
all application or future vulnerabilities are absent. The previous deepmerge
entry is not present in the current audit and has not been hidden by a filter.

Hostinger must deploy the new workspace configuration, lockfile and patches
together using Node.js 24 and pnpm 11.28.1, then rerun its security scan.

## 2026-11-05: node-forge, minimatch and glob screenshots

All dependency paths now use the following exact pnpm overrides. The lockfile
contains no earlier versions of these three packages.

| Package | Previous versions | Locked version | Upstream security reference |
| --- | --- | --- | --- |
| node-forge | 1.4.0 | 1.4.3 | [Forge changelog](https://github.com/digitalbazaar/forge/blob/v1.4.3/CHANGELOG.md) |
| minimatch | 3.1.5, 5.1.9, 9.0.9, 10.2.4 | 11.0.1 | [CVE-2026-118764](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249) |
| glob | 10.5.0, 11.1.0, 13.0.6 | 14.0.2 | [CVE-2026-118773](https://github.com/isaacs/node-glob/security/advisories/GHSA-3g3m-2fjr-6pw4) |

Forge 1.4.3 includes the 1.4.1 fixes for the screenshots' CVE-2026-118779,
CVE-2026-118782, CVE-2026-119188, CVE-2026-119187, CVE-2026-119190,
CVE-2026-118777, CVE-2026-118778 and CVE-2026-119186, plus subsequent
compatibility and security fixes. The later screenshot's glob 11 and 13
instances are covered by the same global override as glob 10.

Two committed pnpm patches preserve compatibility with older build tools:

- The minimatch CommonJS entry exports the v11 matcher as a callable function
  while retaining its modern named exports. Its matching implementation is
  unchanged.
- ESLint's `import-x/no-internal-modules` rule uses `new Minimatch().match()`
  instead of the removed `makeRe()` API. The rule remains enabled.

Validation: a frozen-lockfile install applies both patches; type checks, lint,
all **266 tests**, the Node production build and SEO/runtime page checks pass.
Six new regression tests exercise legacy matcher calls, bounded pattern and
malformed-PEM processing, sync/async file traversal, cancellation before
directory reads, and RSA/PEM compatibility. The running CNN API returns HTTP
200 with 30 items. Earlier security overrides and application features are
preserved.

The production dependency audit reports **0 advisories**. The complete audit
reports **1 low-severity deepmerge advisory**, with no patched release listed;
it reports no moderate, high or critical findings. None of the screenshots'
three packages appears in the remaining audit findings. These results describe
the local dependency tree, not the current Hostinger deployment. Redeploy the
updated branch and rescan as described below.

## 2026-10-30: five seroval advisories

The screenshot's five `seroval` findings are addressed by pinning the existing
pnpm override to **1.6.11** and regenerating the lockfile. TanStack Router and
`seroval-plugins` now resolve a single `seroval@1.6.11` instead of 1.6.7.
No other resolved package version, earlier security fix or application feature
is changed by this update.

| Advisory | Earliest patched version |
| --- | --- |
| [CVE-2026-116580](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-7rv5-mrxv-xcr9) — async-iterator source validation | 1.6.8 |
| [CVE-2026-116581](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-97r2-qh9m-474h) — array and sequence metadata denial of service | 1.6.8 |
| [CVE-2026-116584](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-wp97-x4hv-qvhp) — invalid array element-list length | 1.6.8 |
| [CVE-2026-116582](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-9wx9-5pv9-3349) — RegExp HTML script injection on the 1.x line | 1.6.10 |
| [CVE-2026-116583](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-f86p-h4j2-7qgj) — typed-array constructor code injection | 1.6.11 |

Validation: frozen-lockfile installation, type checks, lint, all **260 tests**,
production build and SEO/runtime page checks passed. The running news API
returned HTTP 200 with 30 CNN items. Focused checks confirmed that `fromJSON`
and `fromCrossJSON` reject non-array element lists; JavaScript-output APIs
ignore an untrusted typed-array constructor name; RegExp sources containing
`<` are escaped; ordinary structured-data round trips still work.

The production-dependency audit reports **0 advisories**. The complete audit
still reports the two build-tool findings listed below (`node-forge` and
`deepmerge`), with no patched upstream versions listed. The five screenshot
findings are absent from the audit and 1.6.7 is absent from the lockfile.
Hostinger must install this lockfile in a fresh deployment and rescan it before
the live application can be considered updated.

## 2026-10-28: qs CVE-2026-110816

The 2026-10-28 screenshot's `qs` finding is fixed by pinning the existing pnpm
override to **6.16.1** and regenerating the lockfile. The only resolved package
changed in this update is `qs` (6.16.0 → 6.16.1); earlier security overrides,
adapter patches and application code remain unchanged.

The [upstream advisory](https://github.com/ljharb/qs/security/advisories/GHSA-6pq8-jhm2-2vcw)
identifies an uncaught exception in comma-array serialization when an element
has a non-callable own `toString`. Versions 6.7.0 through 6.16.0 are affected;
6.16.1 is the patched release. The dependency path is
`nitropack → unstorage → @netlify/blobs → @netlify/dev-utils → netlify → qs`.

Validation for this update: frozen-lockfile installation, type checks, lint,
all **260 tests**, production build and SEO/runtime page checks passed. The
advisory input no longer throws with either value of `encodeValuesOnly`, and
ordinary comma-array serialization and parsing were also checked.

The project production-dependency audit reports **0 advisories**. The complete
audit reports **2** remaining build-tool findings, listed below; neither is
suppressed. These are dated audit results, not a claim that all possible
vulnerabilities are absent. Redeploy Hostinger and scan the new deployment.

## Earlier remediation — 2026-10-24

The six scanner findings in the Hostinger screenshot are addressed in
`package.json` and `pnpm-lock.yaml`. Deploy both files together.

| Package | Previously installed | Locked after this update | Advisory |
| --- | --- | --- | --- |
| undici | 7.29.0 | 7.30.1 | [CVE-2026-109869](https://github.com/advisories/GHSA-xjj6-f33q-929c) |
| toml | 4.3.0 | 5.0.1 | [CVE-2026-114141](https://github.com/BinaryMuse/toml-node/security/advisories/GHSA-4qx8-w7c3-pj3p), [CVE-2026-114143](https://github.com/BinaryMuse/toml-node/security/advisories/GHSA-9j65-hcg3-gc64), [CVE-2026-114144](https://github.com/BinaryMuse/toml-node/security/advisories/GHSA-9qmh-m7c6-f92p) |
| launch-editor | 2.14.1 | 2.14.2 | [CVE-2026-112942](https://github.com/advisories/GHSA-587h-7wmj-h5pm) |
| vite | 7.3.6 | 7.3.7 | [CVE-2026-112942](https://github.com/advisories/GHSA-587h-7wmj-h5pm) |

The follow-up screenshot's Zod 3 and esbuild findings are also addressed:

| Package | Previous dependency tree | Current dependency tree |
| --- | --- | --- |
| zod | 3.24.4 and 4.6.7 | 4.6.7 only |
| esbuild | 0.25.4 and 0.28.1 | 0.28.2 only |

The old `nitro-go` fork has been replaced with official `nitropack` 2.13.5.
This removes the legacy Netlify functions/ZIP toolchain that required Zod 3,
as well as both extract-zip advisories. The package manager now applies an
esbuild override to every dependency path, not only requests for 0.27.x.
The [esbuild advisory](https://github.com/advisories/GHSA-gv7w-rqvm-qjhr)
was withdrawn because the npm package was incorrectly identified, but the
old versions have still been removed to avoid stale scanner findings.

A committed pnpm patch for `vite-plugin-with-nitro` adapts development mode
to official Nitro: forward API requests with their original URL, let other
requests continue through Vite, remove the self-referential development
proxy rule, and close Nitro with Vite. Both ESM and CommonJS entries are
patched. Four HTTP regression cases cover the API root, API query strings,
non-API paths and server cleanup.

The full audit also identified advisories outside the screenshot. This update
raises the security floors for Vitest, busboy, fast-uri, postcss-selector-parser,
serialize-javascript, sharp, shell-quote, source-map-js and Zod 4. The TanStack
router, devtools and build plugin were updated together so the router tooling
uses Zod 4 without overriding its former Zod 3 API requirements.

TOML 5 rejects integers outside JavaScript's safe integer range by default.
See the [upstream changelog](https://github.com/BinaryMuse/toml-node/blob/v5.0.1/CHANGELOG.md)
before adding configuration containing such values.

## Validation

Use the declared package manager, **pnpm 11.28.5**, and Node.js 24. The security
overrides and patches now live in `pnpm-workspace.yaml`, where pnpm 11 reads
them. Do not use the historical pnpm 10 setup to regenerate the migrated
lockfile or omit the workspace file during deployment.

```sh
pnpm install --frozen-lockfile
pnpm audit
pnpm audit --prod
pnpm typecheck
pnpm test --run
pnpm lint .
pnpm build
```

At verification time the full audit decreased from **4 to 1 advisory** in
this follow-up (43 before the first update);
the production dependency audit reported **0 advisories**. All 224
tests, type checks, lint and Node server production build passed. The running
build also passed `pnpm check:seo`, and the CNN API returned HTTP 200 with
30 items. The development server also returned HTTP 200 for its page and
CNN API after the adapter patch. Audits are a dated dependency check, not a guarantee against all
application or future vulnerabilities.

## Historical remaining build dependency advisory — 2026-11-05

At the 2026-11-05 check, one low-severity advisory remains visible in the full
audit. It is not suppressed or treated as fixed:

| Build dependency path | Advisory | Status |
| --- | --- | --- |
| workbox-build / nitropack → @rollup/plugin-node-resolve → deepmerge 4.3.1 | [GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) | Low severity; no patched upstream release listed in the audit. |

The generated `dist/output/server/package.json` and its external runtime
modules do not contain node-forge or zod, and extract-zip is no longer in the
project lockfile. Forge is also patched in the development/build dependency
tree. Resolving the remaining deepmerge finding requires an upstream fix or
replacement of the affected development tooling.

## Hostinger deployment

Redeploy the updated GitHub `main` branch using the existing Node application
configuration: build `pnpm run build`, public output `dist/output/public`,
entry file `dist/output/server/index.mjs`. If offered, clear the old build
cache when redeploying, then run Hostinger's security scan again.

Local verification does not confirm that Hostinger has deployed this commit.
The screenshot's findings are only resolved on the live server after the new
dependencies have been installed and that deployment has completed.
