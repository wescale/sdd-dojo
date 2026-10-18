// Prints the versions currently in production, as Markdown, for the weekly release notes.
// Usage: npm run release-notes   (needs a running Catalog server; set CATALOG_URL to target another one)

type ServiceDto = { name: string; currentVersion: string };

const baseUrl = process.env.CATALOG_URL ?? "http://localhost:3000";

const response = await fetch(`${baseUrl}/services`);
if (!response.ok) {
  console.error(`GET /services failed: ${response.status}`);
  process.exit(1);
}

const services = (await response.json()) as ServiceDto[];

console.log("## Versions in production\n");
for (const service of services) {
  console.log(`- ${service.name}: ${service.currentVersion}`);
}
