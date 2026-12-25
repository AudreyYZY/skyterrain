import { getRouteById } from "@/lib/routes";
import { getCityById, getCountryOverview } from "@/lib/places-registry";
import { getTerrainEntry } from "@/lib/terrain-registry";
import { resolveLesson } from "@/lib/terrain-lesson";
import { resolveTravelGuide, travelGuideToSections } from "@/lib/travel-lesson";
import type { Language } from "@/lib/i18n";
import type { FlightRoute } from "@/types/route";
import type { TerrainEntry } from "@/lib/terrain-registry";
import type { CityEntry, CountryOverviewEntry } from "@/lib/places-registry";

export const CONTENT_TYPES = ["city", "country", "terrain", "route"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export type ContentLocale = "zh-CN" | "en-US";

export interface ContentCoordinates {
  lat: number;
  lon: number;
}

export interface ContentSection {
  key: string;
  heading?: string;
  text: string;
}

/** Stable, transport-safe representation shared by static and database backends. */
export interface ContentResource {
  id: string;
  type: ContentType;
  slug: string;
  nameZh: string;
  nameEn: string;
  country?: string;
  regionId?: string;
  coordinates?: ContentCoordinates;
  sections: ContentSection[];
  /** Original domain object for the map and existing UI adapters. */
  data: CityEntry | CountryOverviewEntry | TerrainEntry | FlightRoute;
  sources: string[];
  updatedAt?: string;
  published: boolean;
}

export interface ContentRepository {
  get(type: ContentType, id: string, locale?: ContentLocale): Promise<ContentResource | null>;
}

function languageOf(locale: ContentLocale): Language {
  return locale === "en-US" ? "en-US" : "zh-CN";
}

function routeNames(route: FlightRoute): { nameZh: string; nameEn: string } {
  return { nameZh: route.name, nameEn: route.nameEn ?? route.name };
}

function routeCoordinates(route: FlightRoute): ContentCoordinates | undefined {
  const first = route.waypoints.find((waypoint) => waypoint.kind === "city" || waypoint.kind === "feature");
  return first && (first.kind === "city" || first.kind === "feature")
    ? { lat: first.lat, lon: first.lon }
    : undefined;
}

function routeSections(route: FlightRoute, locale: ContentLocale): ContentSection[] {
  const description = locale === "en-US" ? route.descriptionEn ?? route.description : route.description;
  return description.trim() ? [{ key: "description", text: description }] : [];
}

/** Build the stable resource envelope from the existing static registries. */
export class StaticContentRepository implements ContentRepository {
  async get(type: ContentType, id: string, locale: ContentLocale = "zh-CN"): Promise<ContentResource | null> {
    if (type === "city") {
      const city = getCityById(id);
      if (!city) return null;
      const guide = await resolveTravelGuide(id, languageOf(locale));
      return {
        id: city.id,
        type,
        slug: city.id,
        nameZh: city.nameZh,
        nameEn: city.nameEn,
        country: city.country,
        coordinates: { lat: city.lat, lon: city.lon },
        sections: guide ? travelGuideToSections(guide, languageOf(locale)) : [],
        data: city,
        sources: [city.source],
        published: true,
      };
    }

    if (type === "country") {
      const country = getCountryOverview(id);
      if (!country) return null;
      const guide = await resolveTravelGuide(`${id}-overview`, languageOf(locale));
      return {
        id: country.country,
        type,
        slug: country.country,
        nameZh: country.nameZh,
        nameEn: country.nameEn,
        country: country.country,
        sections: guide ? travelGuideToSections(guide, languageOf(locale)) : [],
        data: country,
        sources: [],
        published: true,
      };
    }

    if (type === "terrain") {
      const terrain = getTerrainEntry(id);
      if (!terrain) return null;
      const lesson = await resolveLesson(id, languageOf(locale), { nameZh: terrain.nameZh });
      const sections = lesson
        ? Object.entries(lesson)
            .filter(([, text]) => typeof text === "string" && text.trim().length > 0)
            .map(([key, text]) => ({ key, text: text as string }))
        : [];
      return {
        id: terrain.id,
        type,
        slug: terrain.id,
        nameZh: terrain.nameZh,
        nameEn: terrain.nameEn,
        country: terrain.country,
        regionId: terrain.regionId,
        coordinates: { lat: terrain.landmark.lat, lon: terrain.landmark.lon },
        sections,
        data: terrain,
        sources: [terrain.source],
        published: true,
      };
    }

    const route = getRouteById(id);
    if (!route) return null;
    const names = routeNames(route);
    return {
      id: route.id,
      type,
      slug: route.id,
      ...names,
      country: route.depCountry,
      coordinates: routeCoordinates(route),
      sections: routeSections(route, locale),
      data: route,
      sources: route.source ? [route.source.ref] : [],
      published: true,
    };
  }
}

interface SupabaseRow {
  id: string;
  resource_type: ContentType;
  slug: string;
  name_zh: string;
  name_en: string;
  country: string | null;
  region_id: string | null;
  coordinates: ContentCoordinates | null;
  payload: CityEntry | CountryOverviewEntry | TerrainEntry | FlightRoute;
  sources: string[] | null;
  updated_at: string | null;
  published: boolean;
}

interface SupabaseSectionRow {
  resource_type: ContentType;
  section_key: string;
  heading: string | null;
  body: string;
}

/** Minimal PostgREST adapter; no Supabase SDK is required in the server runtime. */
export class SupabaseContentRepository implements ContentRepository {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  async get(type: ContentType, id: string, locale: ContentLocale = "zh-CN"): Promise<ContentResource | null> {
    const query = new URLSearchParams({
      resource_type: `eq.${type}`,
      id: `eq.${id}`,
      published: "eq.true",
      select: "id,resource_type,slug,name_zh,name_en,country,region_id,coordinates,payload,sources,updated_at,published",
      limit: "1",
    });
    const row = await this.request<SupabaseRow[]>(`content_resources?${query}`);
    const resource = row[0];
    if (!resource) return null;

    const sectionQuery = new URLSearchParams({
      resource_type: `eq.${resource.resource_type}`,
      resource_id: `eq.${resource.id}`,
      locale: `eq.${locale}`,
      select: "resource_type,section_key,heading,body,sort_order",
      order: "sort_order.asc",
    });
    const sections = await this.request<SupabaseSectionRow[]>(`content_sections?${sectionQuery}`);
    return {
      id: resource.id,
      type: resource.resource_type,
      slug: resource.slug,
      nameZh: resource.name_zh,
      nameEn: resource.name_en,
      country: resource.country ?? undefined,
      regionId: resource.region_id ?? undefined,
      coordinates: resource.coordinates ?? undefined,
      sections: sections.map((section) => ({ key: section.section_key, heading: section.heading ?? undefined, text: section.body })),
      data: resource.payload,
      sources: resource.sources ?? [],
      updatedAt: resource.updated_at ?? undefined,
      published: resource.published,
    };
  }

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/rest/v1/${path}`, {
      headers: { apikey: this.apiKey, Authorization: `Bearer ${this.apiKey}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Supabase content request failed (${response.status}): ${detail || response.statusText}`);
    }
    return (await response.json()) as T;
  }
}

let repository: ContentRepository | undefined;

export function getContentRepository(): ContentRepository {
  if (repository) return repository;
  const backend = process.env.CONTENT_REPOSITORY?.trim().toLowerCase() || "static";
  if (backend === "static") return (repository = new StaticContentRepository());
  if (backend !== "supabase") {
    throw new Error(`Unsupported CONTENT_REPOSITORY=${backend}; expected "static" or "supabase"`);
  }
  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  if (!url || !key) {
    throw new Error("CONTENT_REPOSITORY=supabase requires SUPABASE_URL and SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)");
  }
  return (repository = new SupabaseContentRepository(url, key));
}

export function resetContentRepositoryForTests(): void {
  repository = undefined;
}
