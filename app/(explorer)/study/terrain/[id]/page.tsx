import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildResourcePath } from "@/lib/resource-routes";
import { getTerrainEntry } from "@/lib/terrain-registry";

type TerrainPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: TerrainPageProps): Promise<Metadata> {
  const { id } = await params;
  const terrain = getTerrainEntry(id);
  if (!terrain) return {};
  const canonical = buildResourcePath({ type: "terrain", id });
  return {
    title: `${terrain.nameZh} · ${terrain.nameEn} | SkyTerrain`,
    description: `从飞机视角认识${terrain.nameZh}的地貌特征、形成过程与空中识别方法。`,
    alternates: { canonical },
  };
}

export default async function TerrainResourcePage({ params }: TerrainPageProps) {
  const { id } = await params;
  if (!getTerrainEntry(id)) notFound();
  return null;
}
