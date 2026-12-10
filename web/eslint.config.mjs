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

function forbidLayers(from, layers) {
  return layers.map((layer) => ({
    regex: below(layer),
    message: `${from}/ must not import from ${layer}/. ${WHY}`,
  }));
}

const LAYER_RULES = {
  domain: forbidLayers("domain", ["features", "components", "state", "app", "server", "client"]),
  data: forbidLayers("data", ["features", "components", "state", "app"]),
  state: forbidLayers("state", ["features", "components", "app"]),
  client: [serverOnlyProtocol("client")],
  components: [serverOnlyProtocol("components")],
};

function serverOnlyProtocol(from) {
  return {
    regex: below("server", ["@/server/chat-protocol"]),
    message: `${from}/ may import only server/chat-protocol from server/. ${WHY}`,
  };
}

/** Files exactly `depth` folders below `root`, and the pattern stopping them climbing out. */
function byDepth(root, patterns) {
  return Array.from({ length: MAX_DEPTH }, (_, i) => {
    const depth = i + 1;
    const dirs = "/*".repeat(depth - 1);
    return {
      files: [`${root}${dirs}/*.{${SOURCE.join(",")}}`],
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
 * TEMPORARY: features/templates and features/hackathon import each other today.
 * These exact imports are allowed so lint passes; remove this list once the
 * hackathon plan module lands and the cycle is gone. Do not add to it.
 */
const TEMPORARY_FEATURE_IMPORTS = [
  {
    files: ["src/features/hackathon/TeamRoute.tsx"],
    feature: "hackathon",
    allow: ["@/features/templates/types"],
  },
  {
    files: ["src/features/hackathon/day-tasks.ts"],
    feature: "hackathon",
    allow: ["@/features/templates/catalogue", "@/features/templates/types"],
  },
  {
    files: [
      "src/features/templates/DayTimeline.tsx",
      "src/features/templates/catalogue.ts",
      "src/features/templates/slices.ts",
      "src/features/templates/types.ts",
    ],
    feature: "templates",
    allow: ["@/features/hackathon/day-structure"],
  },
];

const layerConfigs = [
  ...Object.entries(LAYER_RULES).flatMap(([layer, patterns]) => byDepth(`src/${layer}`, patterns)),
  ...FEATURES.flatMap((feature) =>
    byDepth(`src/features/${feature}`, otherFeatures(feature, FEATURES)),
  ),
  // Top-level files of a feature sit at depth 1, which is where every temporary import lives.
  ...TEMPORARY_FEATURE_IMPORTS.map(({ files, feature, allow }) => ({
    files,
    rules: byDepth(`src/features/${feature}`, otherFeatures(feature, FEATURES, allow))[0].rules,
  })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layerConfigs,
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
