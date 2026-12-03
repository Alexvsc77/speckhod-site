import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const basePath = "/speckhod-site";
const publicOrigin = "https://alexvsc77.github.io";
const publicDirectory = "src/app/(public)";
const output = resolve(process.argv[2] || "out");
if (existsSync(output))
  throw new Error(`Choose a new output directory. Already exists: ${output}`);

// Set this to the production HTTPS origin where /api/order-form is served.
const configuredApi = process.env.NEXT_PUBLIC_SPECKHOD_API_URL;
const api = configuredApi ? new URL(configuredApi) : null;
const configuredFunction = process.env.NEXT_PUBLIC_SPECKHOD_FUNCTION_URL;
const functionUrl = configuredFunction ? new URL(configuredFunction) : null;
if (
  functionUrl &&
  (functionUrl.protocol !== "https:" ||
    !/^[a-z]{20}\.supabase\.co$/.test(functionUrl.host) ||
    functionUrl.pathname !== "/functions/v1/speckhod-requests" ||
    functionUrl.username ||
    functionUrl.password ||
    functionUrl.search ||
    functionUrl.hash)
)
  throw new Error("Set the HTTPS URL of the speckhod-requests Edge Function.");

if (
  api &&
  (api.protocol !== "https:" ||
    api.origin === publicOrigin ||
    api.username ||
    api.password ||
    api.pathname !== "/" ||
    api.search ||
    api.hash)
)
  throw new Error(
    "NEXT_PUBLIC_SPECKHOD_API_URL must be a separate HTTPS origin.",
  );

const catalogPath = "prisma/public-catalog.json";
const catalog = JSON.parse(readFileSync(join(root, catalogPath), "utf8"));
const { publishedRegionalPages } =
  await import("../src/modules/catalog/regional-pages.ts");
const regions = publishedRegionalPages(
  new Set(catalog.map(({ slug }) => slug)),
);
const stage = mkdtempSync(join(tmpdir(), "speckhod-pages-"));

function transform(path, edit) {
  const file = join(stage, path);
  const previous = readFileSync(file, "utf8");
  const next = edit(previous);
  if (next === previous) throw new Error(`Could not adapt ${path}`);
  writeFileSync(file, next);
}

function appendPage(path, source) {
  transform(
    `${publicDirectory}/${path}/page.tsx`,
    (file) => `${file}\n${source}\n`,
  );
}

try {
  for (const path of [
    "next.config.ts",
    "package.json",
    "postcss.config.mjs",
    "tsconfig.json",
    catalogPath,
    "src",
  ]) {
    const target = join(stage, path);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(root, path), target, { recursive: true });
  }
  const imageDirectory = join(stage, "public", "images");
  mkdirSync(imageDirectory, { recursive: true });
  for (const name of readdirSync(join(root, "public", "images"))) {
    if (
      /^(hero-tow|tow-truck\.webp$|manipulator\.webp$|social-card\.webp$)/.test(
        name,
      )
    )
      cpSync(join(root, "public", "images", name), join(imageDirectory, name));
  }
  symlinkSync(join(root, "node_modules"), join(stage, "node_modules"), "dir");

  // Keep request-time routes in the server build.
  for (const path of [
    "src/app/api",
    "src/proxy.ts",
    `${publicDirectory}/tracking/[token]`,
    ...(!regions.length ? [`${publicDirectory}/services/[slug]/[region]`] : []),
  ]) {
    rmSync(join(stage, path), { recursive: true, force: true });
  }

  for (const path of readdirSync(join(stage, "src/app"), { recursive: true })) {
    if (!path.endsWith(".ts") && !path.endsWith(".tsx")) continue;
    const file = join(stage, "src/app", path);
    const contents = readFileSync(file, "utf8");
    writeFileSync(
      file,
      contents.replaceAll(
        'dynamic = "force-dynamic"',
        'dynamic = "force-static"',
      ),
    );
  }

  // During prerendering use the published catalog as the source of public content.
  writeFileSync(
    join(stage, "src/modules/catalog/catalog.ts"),
    `import "server-only";
import catalog from "../../../prisma/public-catalog.json";

export async function listPublicCategories() {
  return catalog.map(({ slug, title, summary, services }) => ({ slug, title, summary, services }));
}

export async function getPublicCategory(slug: string) {
  return (await listPublicCategories()).find((category) => category.slug === slug) ?? null;
}
`,
  );
  transform(
    "src/modules/pricing/pricing-service.ts",
    (source) =>
      `import catalog from "../../../prisma/public-catalog.json";
import type { PricingModel } from "@/generated/prisma/enums";
${source.replace(
  /export async function calculationOptions\(\) \{[\s\S]*?\n}(?=\n\nexport type CalculationOption)/,
  `export async function calculationOptions() {
  return catalog.map(({ slug, title, pricingModel, services, rules }) => ({
    slug, title, services, pricingModel: pricingModel as PricingModel,
    rateCard: publicRateCard(rules),
  }));
}`,
)}`,
  );
  transform("src/modules/orders/consent.ts", (source) =>
    source.replace(
      /export async function visibleConsent\(\) \{[\s\S]*?\n}/,
      "export async function visibleConsent() { return null; }",
    ),
  );
  appendPage(
    "[page]",
    "export function generateStaticParams() { return Object.keys(pages).map((page) => ({ page })); }",
  );
  appendPage(
    "legal/[document]",
    "export function generateStaticParams() { return Object.keys(documents).map((document) => ({ document })); }",
  );
  appendPage(
    "services/[slug]",
    "export async function generateStaticParams() { return (await listPublicCategories()).map(({ slug }) => ({ slug })); }",
  );
  if (regions.length)
    appendPage(
      "services/[slug]/[region]",
      `export function generateStaticParams() {
  return ${JSON.stringify(regions.map(({ category, region }) => ({ slug: category, region })))};
}`,
    );

  transform(`${publicDirectory}/order/page.tsx`, (source) =>
    source
      .replace(
        /export default async function OrderPage\([\s\S]*?\) \{/,
        "export default async function OrderPage() {",
      )
      .replace("[options, consent, query]", "[options, consent]")
      .replace(/    searchParams,\n/, "")
      .replace(/          preselect=\{query\.category\}\n/, ""),
  );

  // The hosted receipt is shown directly after a confirmed submission.
  transform(
    `${publicDirectory}/order/success/page.tsx`,
    () =>
      `import Link from "next/link";
export const metadata = { title: "Подтверждение заявки", robots: { index: false, follow: false } };
export default function SuccessPage() {
  return <section className="section"><div className="wrap">
    <h1 className="page-title">Квитанция недоступна</h1>
    <p className="lead">Если у тебя есть ссылка на заявку, проверь её статус.</p>
    <Link className="button button-primary" href="/tracking">Проверить статус</Link>
  </div></section>;
}
`,
  );
  transform(
    `${publicDirectory}/calculator/page.tsx`,
    () =>
      `import Link from "next/link";
export const metadata = { title: "Заказать технику", robots: { index: false, follow: false } };
export default function LegacyBookingPage() {
  return <section className="section"><div className="wrap">
    <h1 className="page-title">Заказать технику</h1>
    <Link className="button button-primary" href="/order">Оставить заявку</Link>
  </div></section>;
}
`,
  );

  for (const path of [
    "src/components/home/hero.tsx",
    "src/modules/catalog/content.ts",
  ])
    transform(path, (source) =>
      source.replaceAll("/images/", `${basePath}/images/`),
    );
  // Next Link handles the base path. The home catalog also has a plain href.
  transform(`${publicDirectory}/page.tsx`, (source) =>
    source.replace(
      "href={`/services/${category.slug}`}",
      "href={`" + basePath + "/services/${category.slug}/`}",
    ),
  );
  transform("src/app/sitemap.ts", (source) =>
    source.replace(
      "new URL(path, url)",
      `new URL(${JSON.stringify(basePath)} + path, url)`,
    ),
  );
  transform("src/app/robots.ts", (source) =>
    source
      .replace(
        'new URL("/sitemap.xml", url)',
        `new URL("${basePath}/sitemap.xml", url)`,
      )
      .replace(
        /disallow: (\[[^\n]+\])/g,
        `disallow: $1.map((path) => "${basePath}" + path)`,
      ),
  );

  const result = spawnSync(
    process.execPath,
    [
      join(stage, "node_modules", "next", "dist", "bin", "next"),
      "build",
      "--webpack",
    ],
    {
      cwd: stage,
      stdio: "inherit",
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NEXT_TELEMETRY_DISABLED: "1",
        NEXT_PUBLIC_SPECKHOD_STATIC: "true",
        NEXT_PUBLIC_SPECKHOD_BASE_PATH: basePath,
        NEXT_PUBLIC_SPECKHOD_API_URL: api?.origin || "",
        NEXT_PUBLIC_SPECKHOD_FUNCTION_URL: functionUrl?.href || "",
        PUBLIC_APP_URL: `${publicOrigin}${basePath}/`,
        CONTACT_PHONE: "+7 (968) 742-18-68",
        CONTACT_EMAIL: "hoderyangarik07@gmail.com",
      },
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("The static Next.js build failed.");

  writeFileSync(join(stage, "out", ".nojekyll"), "");
  cpSync(join(stage, "out"), output, {
    recursive: true,
    errorOnExist: true,
    force: false,
  });
  console.log(`GitHub Pages exported to ${output}`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
