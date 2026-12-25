import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCityById } from "@/lib/places-registry";
import { buildResourcePath } from "@/lib/resource-routes";

type CityPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { id } = await params;
  const city = getCityById(id);
  if (!city) return {};
  const canonical = buildResourcePath({ type: "city", id });
  return {
    title: `${city.nameZh} · ${city.nameEn} | SkyTerrain`,
    description: `在 SkyTerrain 的三维地球中探索${city.nameZh}的城市结构、交通与旅行地理。`,
    alternates: { canonical },
  };
}

export default async function CityResourcePage({ params }: CityPageProps) {
  const { id } = await params;
  if (!getCityById(id)) notFound();
  return null;
}
