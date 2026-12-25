import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildResourcePath } from "@/lib/resource-routes";
import { getRouteById } from "@/lib/routes";

type RoutePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: RoutePageProps): Promise<Metadata> {
  const { id } = await params;
  const route = getRouteById(id);
  if (!route) return {};
  const canonical = buildResourcePath({ type: "route", id });
  return {
    title: `${route.name} · ${route.nameEn ?? route.name} | SkyTerrain`,
    description: route.description ?? `在 SkyTerrain 中沿 ${route.name} 探索航线地理。`,
    alternates: { canonical },
  };
}

export default async function RouteResourcePage({ params }: RoutePageProps) {
  const { id } = await params;
  if (!getRouteById(id)) notFound();
  return null;
}
