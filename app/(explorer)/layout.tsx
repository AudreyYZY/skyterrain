import ExplorerApp from "@/components/ExplorerApp";

/**
 * Keep the Cesium explorer mounted while the leaf resource page changes.
 *
 * The leaf pages validate IDs and provide resource metadata; ExplorerApp reads
 * the canonical pathname and restores the matching selection. Keeping the map
 * in this shared layout prevents a full Cesium teardown on every city, terrain,
 * or route navigation.
 */
export default function ExplorerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ExplorerApp />
      {children}
    </>
  );
}
