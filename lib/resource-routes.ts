/**
 * Canonical resource URLs and lookup boundary.
 *
 * The UI may continue to use the current in-memory registries, but it should
 * address a resource by this module's stable URL instead of by transient React
 * state.  The repository interface is deliberately small so the static
 * implementation can later be replaced by a database-backed implementation.
 */

import { getRouteById } from "@/lib/routes";
import {
  continentOfCountry,
  getCityById,
  getCountryOverview,
  type CityEntry,
  type CountryOverviewEntry,
} from "@/lib/places-registry";
import { getTerrainEntry, type TerrainEntry } from "@/lib/terrain-registry";
import type { FlightRoute } from "@/types/route";

export type ResourceType = "city" | "country" | "terrain" | "route";
export type ResourceMode = "travel" | "study" | "both";

export interface ResourcePathReference {
  type: ResourceType;
  id: string;
}

export interface ResourceRepository {
  getCity(id: string): CityEntry | undefined;
  getCountry(id: string): CountryOverviewEntry | undefined;
  getTerrain(id: string): TerrainEntry | undefined;
  getRoute(id: string): FlightRoute | undefined;
}

export const STATIC_RESOURCE_REPOSITORY: ResourceRepository = {
  getCity: getCityById,
  getCountry: getCountryOverview,
  getTerrain: getTerrainEntry,
  getRoute: getRouteById,
};

export interface ResolvedResource {
  /** Canonical resource identity used by pages and client navigation. */
  reference: ResourcePathReference;
  /** City = travel, terrain = study, route = available in both modes. */
  mode: ResourceMode;
  /** One or more continent slugs. A transcontinental route can have two. */
  regions: string[];
  value: CityEntry | CountryOverviewEntry | TerrainEntry | FlightRoute;
}

export type ParseResourcePathResult =
  | { ok: true; reference: ResourcePathReference }
  | {
      ok: false;
      code: "not-resource-path" | "malformed-path" | "invalid-type" | "invalid-id";
      message: string;
    };

export type ResolveResourceResult =
  | { ok: true; resource: ResolvedResource }
  | {
      ok: false;
      code:
        | "not-resource-path"
        | "malformed-path"
        | "invalid-type"
        | "invalid-id"
        | "not-found";
      message: string;
      reference?: ResourcePathReference;
    };

const TYPE_BY_SEGMENT: Record<string, ResourceType> = {
  city: "city",
  country: "country",
  terrain: "terrain",
  route: "route",
};

function invalid(
  code: Extract<ParseResourcePathResult, { ok: false }>["code"],
  message: string,
): ParseResourcePathResult {
  return { ok: false, code, message };
}

/** Return true for the three resource kinds accepted by the canonical URLs. */
export function isResourceType(value: string): value is ResourceType {
  return Object.prototype.hasOwnProperty.call(TYPE_BY_SEGMENT, value);
}

/**
 * Build a canonical pathname. IDs are encoded as one segment; a slash in an
 * ID is rejected so a resource can never accidentally escape its route.
 */
export function buildResourcePath(reference: ResourcePathReference): string {
  if (!isResourceType(reference.type)) {
    throw new Error(`Unsupported resource type: ${String(reference.type)}`);
  }
  if (!isSafeResourceId(reference.id)) {
    throw new Error("Resource id must be a non-empty single URL segment");
  }
  const prefix = reference.type === "route" ? "" : `/${modeSegment(reference.type)}`;
  return `${prefix}/${reference.type}/${encodeURIComponent(reference.id)}`;
}

function modeSegment(type: ResourceType): "travel" | "study" {
  return type === "city" || type === "country" ? "travel" : "study";
}

function isSafeResourceId(id: string): boolean {
  return id.length > 0 && !id.includes("/") && !id.includes("\\") && !/[\u0000-\u001f\u007f]/.test(id);
}

function pathnameOf(input: string | URL): string | null {
  if (input instanceof URL) return input.pathname;
  if (!input) return null;
  try {
    // Absolute URLs are accepted for link sharing; relative paths are resolved
    // against a harmless origin. Query strings and hashes do not affect identity.
    return new URL(input, "https://skyterrain.invalid").pathname;
  } catch {
    return null;
  }
}

/** Parse only the canonical URL shape; it does not touch content registries. */
export function parseResourcePath(input: string | URL): ParseResourcePathResult {
  const pathname = pathnameOf(input);
  if (!pathname) return invalid("malformed-path", "The URL cannot be parsed");

  const segments = pathname.split("/").filter(Boolean);
  const isRoutePath = segments.length === 2 && segments[0] === "route";
  if (isRoutePath) {
    const [, encodedId] = segments;
    let id: string;
    try {
      id = decodeURIComponent(encodedId);
    } catch {
      return invalid("malformed-path", "Resource id is not valid URL encoding");
    }
    if (!isSafeResourceId(id)) return invalid("invalid-id", "Resource id must be one non-empty URL segment");
    return { ok: true, reference: { type: "route", id } };
  }
  if (segments.length !== 3) {
    return invalid(
      "not-resource-path",
      "Expected /travel/city/<id>, /travel/country/<id>, /study/terrain/<id>, or /route/<id>",
    );
  }
  const [mode, typeSegment, encodedId] = segments;
  if (mode !== "travel" && mode !== "study") {
    return invalid("not-resource-path", "The first segment must be travel or study");
  }
  const type = TYPE_BY_SEGMENT[typeSegment];
  if (!type) return invalid("invalid-type", `Unsupported resource type: ${typeSegment}`);
  if (modeSegment(type) !== mode) {
    return invalid("invalid-type", `${type} resources belong under /${modeSegment(type)}`);
  }
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return invalid("malformed-path", "Resource id is not valid URL encoding");
  }
  if (!isSafeResourceId(id)) return invalid("invalid-id", "Resource id must be one non-empty URL segment");
  return { ok: true, reference: { type, id } };
}

function routeRegions(route: FlightRoute): string[] {
  return [...new Set([route.depCountry, route.arrCountry]
    .map(continentOfCountry)
    .filter((value): value is string => Boolean(value)))];
}

/** Parse and resolve an URL through the supplied repository boundary. */
export function resolveResourcePath(
  input: string | URL,
  repository: ResourceRepository = STATIC_RESOURCE_REPOSITORY,
): ResolveResourceResult {
  const parsed = parseResourcePath(input);
  if (!parsed.ok) return parsed;
  const { type, id } = parsed.reference;

  if (type === "city") {
    const value = repository.getCity(id);
    if (!value) return notFound(parsed.reference);
    const region = continentOfCountry(value.country);
    return {
      ok: true,
      resource: { reference: parsed.reference, mode: "travel", regions: region ? [region] : [], value },
    };
  }
  if (type === "country") {
    const value = repository.getCountry(id);
    if (!value) return notFound(parsed.reference);
    const region = continentOfCountry(value.country);
    return {
      ok: true,
      resource: { reference: parsed.reference, mode: "travel", regions: region ? [region] : [], value },
    };
  }
  if (type === "terrain") {
    const value = repository.getTerrain(id);
    if (!value) return notFound(parsed.reference);
    return {
      ok: true,
      resource: { reference: parsed.reference, mode: "study", regions: [value.regionId], value },
    };
  }

  const value = repository.getRoute(id);
  if (!value) return notFound(parsed.reference);
  return {
    ok: true,
    resource: { reference: parsed.reference, mode: "both", regions: routeRegions(value), value },
  };
}

function notFound(reference: ResourcePathReference): ResolveResourceResult {
  return {
    ok: false,
    code: "not-found",
    message: `No ${reference.type} resource exists for id "${reference.id}"`,
    reference,
  };
}

/** Validate a path against both its canonical shape and the current repository. */
export function validateResourcePath(
  input: string | URL,
  repository: ResourceRepository = STATIC_RESOURCE_REPOSITORY,
): ResolveResourceResult {
  return resolveResourcePath(input, repository);
}
