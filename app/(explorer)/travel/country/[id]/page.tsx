import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCountryOverview } from "@/lib/places-registry";
import { buildResourcePath } from "@/lib/resource-routes";

type CountryPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: CountryPageProps): Promise<Metadata> {
  const { id } = await params;
  const country = getCountryOverview(id);
  if (!country) return {};
  const canonical = buildResourcePath({ type: "country", id });
  return {
    title: `${country.nameZh} · ${country.nameEn} | SkyTerrain`,
    description: `在 SkyTerrain 的三维地球中浏览${country.nameZh}的旅行地理、城市与地貌。`,
    alternates: { canonical },
  };
}

export default async function CountryResourcePage({ params }: CountryPageProps) {
  const { id } = await params;
  if (!getCountryOverview(id)) notFound();
  return null;
}
