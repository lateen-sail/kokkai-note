import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface LicensedPackage {
  name: string;
  versions: string[];
  paths: string[];
  license: string;
}

const OUTPUT = "public/THIRD_PARTY_LICENSES.txt";
const LICENSE_FILE = /^(licen[cs]e|notice|copying)/i;
const SEPARATOR = `\n\n${"-".repeat(80)}\n\n`;

function listPackages(): LicensedPackage[] {
  const json = execFileSync("pnpm", ["licenses", "list", "--prod", "--json"], {
    encoding: "utf8",
  });
  const byLicense = JSON.parse(json) as Record<string, LicensedPackage[]>;
  return Object.values(byLicense)
    .flat()
    .sort((a, b) => a.name.localeCompare(b.name));
}

function readLicenseTexts(path: string): string[] {
  return readdirSync(path)
    .filter((file) => LICENSE_FILE.test(file))
    .sort()
    .map((file) => readFileSync(join(path, file), "utf8").trim());
}

function formatPackage(pkg: LicensedPackage): string {
  const texts = [...new Set(pkg.paths.flatMap(readLicenseTexts))];
  const body = texts.length > 0 ? texts.join("\n\n") : pkg.license;
  return `${pkg.name}@${pkg.versions.join(", ")}\nLicense: ${pkg.license}\n\n${body}`;
}

writeFileSync(OUTPUT, `${listPackages().map(formatPackage).join(SEPARATOR)}\n`);
