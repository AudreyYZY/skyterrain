import { ALL_CITIES } from "@/lib/content/_generated/cities";
import { ALL_TERRAINS } from "@/lib/content/_generated/terrain-registry";
import { COUNTRY_OVERVIEWS } from "@/lib/places-registry";
import { ALL_ROUTES } from "@/data/routes/manifest";
import { StaticContentRepository } from "@/lib/content-repository";
import { getTerrainEntry } from "@/lib/terrain-registry";

const repository = new StaticContentRepository();
const missing: string[] = [];
const duplicateIds = new Set<string>();
const seenIds = new Set<string>();

function checkUnique(type: string, id: string): void {
  const key = `${type}:${id}`;
  if (seenIds.has(key)) duplicateIds.add(key);
  seenIds.add(key);
}

for (const city of ALL_CITIES) {
  checkUnique("city", city.id);
  const resource = await repository.get("city", city.id, "zh-CN");
  if (!resource) missing.push(`city:${city.id}`);
}

for (const terrain of ALL_TERRAINS) {
  checkUnique("terrain", terrain.id);
  const resource = await repository.get("terrain", terrain.id, "zh-CN");
  if (!resource) missing.push(`terrain:${terrain.id}`);
}

for (const country of COUNTRY_OVERVIEWS) {
  checkUnique("country", country.country);
  const resource = await repository.get("country", country.country, "zh-CN");
  if (!resource) missing.push(`country:${country.country}`);
}

for (const route of ALL_ROUTES) {
  checkUnique("route", route.id);
  const resource = await repository.get("route", route.id, "zh-CN");
  if (!resource) missing.push(`route:${route.id}`);
  for (const waypoint of route.waypoints) {
    if (waypoint.kind === "terrain" && !getTerrainEntry(waypoint.terrainId)) {
      missing.push(`route:${route.id} -> terrain:${waypoint.terrainId}`);
    }
  }
}

console.log(
  `content repository: ${ALL_CITIES.length} cities, ${COUNTRY_OVERVIEWS.length} countries, ${ALL_TERRAINS.length} terrains, ${ALL_ROUTES.length} routes`,
);
if (duplicateIds.size) console.error(`duplicate IDs: ${[...duplicateIds].join(", ")}`);
if (missing.length) console.error(`missing IDs (${missing.length}):\n- ${missing.join("\n- ")}`);

if (duplicateIds.size || missing.length) process.exitCode = 1;
else console.log("content repository check passed: all registry IDs resolve and route terrain references exist");
