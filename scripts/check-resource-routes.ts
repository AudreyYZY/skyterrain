import assert from "node:assert/strict";
import {
  buildResourcePath,
  parseResourcePath,
  resolveResourcePath,
  validateResourcePath,
} from "@/lib/resource-routes";

function expectOk<T extends { ok: boolean }>(result: T): asserts result is T & { ok: true } {
  assert.equal(result.ok, true);
}

const cityPath = buildResourcePath({ type: "city", id: "beijing" });
assert.equal(cityPath, "/travel/city/beijing");
const city = resolveResourcePath(cityPath);
expectOk(city);
assert.equal(city.resource.reference.type, "city");
assert.equal(city.resource.mode, "travel");
assert.deepEqual(city.resource.regions, ["asia"]);

const countryPath = buildResourcePath({ type: "country", id: "china" });
assert.equal(countryPath, "/travel/country/china");
const country = resolveResourcePath(countryPath);
expectOk(country);
assert.equal(country.resource.reference.type, "country");
assert.equal(country.resource.mode, "travel");
assert.deepEqual(country.resource.regions, ["asia"]);

const terrainPath = buildResourcePath({ type: "terrain", id: "gamsberg" });
assert.equal(terrainPath, "/study/terrain/gamsberg");
const terrain = validateResourcePath("https://www.skyterrain.cc/study/terrain/gamsberg?lang=en");
expectOk(terrain);
assert.equal(terrain.resource.mode, "study");
assert.equal(terrain.resource.regions[0], "africa");

const routePath = buildResourcePath({ type: "route", id: "pek-urc" });
assert.equal(routePath, "/route/pek-urc");
const route = resolveResourcePath(routePath);
expectOk(route);
assert.equal(route.resource.mode, "both");
assert.deepEqual(route.resource.regions, ["asia"]);

const encoded = parseResourcePath("/travel/city/%62eijing#overview");
expectOk(encoded);
assert.deepEqual(encoded.reference, { type: "city", id: "beijing" });

for (const path of [
  "/study/city/beijing",
  "/study/country/china",
  "/travel/terrain/gamsberg",
  "/route/does-not-exist",
  "/study/terrain/",
  "/unknown/city/beijing",
  "/travel/city/%E0%A4%A",
]) {
  const result = validateResourcePath(path);
  assert.equal(result.ok, false, `Expected invalid resource path: ${path}`);
}

assert.throws(() => buildResourcePath({ type: "route", id: "bad/id" }));
console.log("resource routes: all checks passed");
