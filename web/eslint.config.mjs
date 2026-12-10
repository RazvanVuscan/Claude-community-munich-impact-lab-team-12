import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Layer rules for web/src, following "Layout of web/src" in docs/architecture.md.
 * Each layer lists the layers it must not import from. Cross-layer imports use the
 * "@/" alias; a relative import may not climb out of its own layer (or, under
 * features/, out of its own feature folder), so the alias rules cannot be bypassed.
 *
 * ESLint replaces a rule's options when several config objects match one file, so
 * every file gets exactly one complete set of restrictions, built below.
 */

const SOURCE = ["ts", "tsx", "js", "jsx", "mjs"];
const MAX_DEPTH = 6;
const WHY = "See 'Layout of web/src' in docs/architecture.md.";

/** Regex source matching an import of `@/<path>` or anything below it, except `allow`. */
function below(path, allow = []) {
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const except = allow.length ? `(?!(?:${allow.map(escape).join("|")})$)` : "";
  return `^${except}@/${escape(path)}(?:/|$)`;
}

function forbidLayers(from, layers, allow = []) {
  return layers.map((layer) => ({
    regex: below(layer, allow),
    message: `${from}/ must not import from ${layer}/. ${WHY}`,
  }));
}

const FORBIDDEN = {
  domain: ["features", "components", "state", "app", "server", "client"],
  data: ["features", "components", "state", "app"],
  state: ["features", "components", "app"],
};

const LAYER_RULES = {
  ...Object.fromEntries(Object.entries(FORBIDDEN).map(([from, layers]) => [from, forbidLayers(from, layers)])),
  client: [serverOnlyProtocol("client")],
  components: [serverOnlyProtocol("components")],
};

function testPatterns(layer) {
  return FORBIDDEN[layer] ? forbidLayers(layer, FORBIDDEN[layer], TEST_FIXTURES) : LAYER_RULES[layer];
}

function serverOnlyProtocol(from) {
  return {
    regex: below("server", ["@/server/chat-protocol"]),
    message: `${from}/ may import only server/chat-protocol from server/. ${WHY}`,
  };
}

/** Files exactly `depth` folders below `root`, and the pattern stopping them climbing out. */
function byDepth(root, patterns, fileGlob = `*.{${SOURCE.join(",")}}`) {
  return Array.from({ length: MAX_DEPTH }, (_, i) => {
    const depth = i + 1;
    const dirs = "/*".repeat(depth - 1);
    return {
      files: [`${root}${dirs}/${fileGlob}`],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              ...patterns,
              {
                regex: `^(?:\\.\\./){${depth}}`,
                message: `Relative imports must stay inside ${root.replace("src/", "")}/; use the "@/" alias. ${WHY}`,
              },
            ],
          },
        ],
      },
    };
  });
}

/** A feature folder must not import another feature folder. */
function otherFeatures(feature, features, allow = []) {
  return features
    .filter((other) => other !== feature)
    .map((other) => ({
      regex: below(`features/${other}`, allow),
      message: `features/${feature} must not import features/${other}; move what both need to domain/ or data/. ${WHY}`,
    }));
}

const FEATURES = readdirSync(new URL("./src/features", import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/*
 * Tests may build the seeded state as a fixture, so a test file may also import
 * state/app-state. Everything else about its layer still applies.
 */
const TEST_FIXTURES = ["@/state/app-state"];
const TEST_FILES = "*.test.{ts,tsx}";

const layerConfigs = [
  ...Object.entries(LAYER_RULES).flatMap(([layer, patterns]) => byDepth(`src/${layer}`, patterns)),
  ...FEATURES.flatMap((feature) =>
    byDepth(`src/features/${feature}`, otherFeatures(feature, FEATURES)),
  ),
  // Later objects replace the rule's options, so test files get their own complete set.
  ...Object.entries(LAYER_RULES).flatMap(([layer]) =>
    byDepth(`src/${layer}`, testPatterns(layer), TEST_FILES),
  ),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layerConfigs,
  // The demo video recorder is a plain Node script run outside the app (see demo-video/README.md).
  {
    files: ["demo-video/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
