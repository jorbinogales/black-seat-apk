import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCenters, getPackages, getYards } from '../api/catalog';
import type { CatalogPackage } from '../api/types';
import type { AuctionYard, Center, ServicePackage } from '../domain/booking';
import type { BusinessUnit } from '../domain/units';
import { auctionYards, centers as mockCenters, getPackage as mockPackage, servicePackages } from '../mocks/catalog';

/**
 * The catalog the booking flow reads. The API holds the server facts (ids, names, duration, price in cents);
 * taglines, includes and addresses live in the front mocks and are merged by id. Prices are always the server's.
 * Outside the app (Storybook) the context default is the plain mocks, so stories keep working.
 */
export interface Catalog {
  status: 'loading' | 'error' | 'ready';
  packages: ServicePackage[];
  getPackage: (id: string) => ServicePackage | undefined;
  getPackagesForUnit: (unit: BusinessUnit) => ServicePackage[];
  centers: Center[];
  yards: AuctionYard[];
  reload: () => void;
}

const build = (packages: ServicePackage[], centers: Center[], yards: AuctionYard[], status: Catalog['status'], reload: () => void): Catalog => ({
  status,
  packages,
  getPackage: (id) => packages.find((p) => p.id === id),
  getPackagesForUnit: (unit) => packages.filter((p) => p.unit === unit),
  centers,
  yards,
  reload,
});

const mockCatalog = build(servicePackages, mockCenters, auctionYards, 'ready', () => {});
const CatalogContext = createContext<Catalog>(mockCatalog);
export const useCatalog = () => useContext(CatalogContext);

/** Server package + front copy (by id). A package the front has no copy for still works, with empty marketing text. */
export function mergePackage(server: CatalogPackage): ServicePackage {
  const copy = mockPackage(server.id);
  return {
    tagline: { es: '', en: '' },
    includes: { es: [], en: [] },
    categories: [],
    ...copy,
    id: server.id,
    unit: server.unit,
    name: server.name,
    durationMin: server.durationMin,
    price: server.price / 100,
    priceFrom: server.priceFrom,
  };
}

type Loaded = { packages: ServicePackage[]; centers: Center[]; yards: AuctionYard[] };

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: Catalog['status']; data: Loaded | null }>({ status: 'loading', data: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setState((s) => (s.data ? s : { status: 'loading', data: null }));
    Promise.all([getPackages(), getCenters(), getYards()]).then(
      ([pkgs, cs, ys]) => {
        if (!alive) return;
        const centerIds = new Set(cs.map((c) => c.id));
        const yardIds = new Set(ys.map((y) => y.id));
        setState({
          status: 'ready',
          data: {
            packages: pkgs.map(mergePackage),
            // Addresses and hours are front content: only offer the ones the server knows.
            centers: mockCenters.filter((c) => centerIds.has(c.id)).map((c) => ({ ...c, units: cs.find((s) => s.id === c.id)?.units ?? c.units })),
            yards: auctionYards.filter((y) => yardIds.has(y.id)),
          },
        });
      },
      () => alive && setState((s) => ({ status: s.data ? 'ready' : 'error', data: s.data })),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  const value = useMemo(
    () => (state.data ? build(state.data.packages, state.data.centers, state.data.yards, state.status, reload) : build([], [], [], state.status, reload)),
    [state, reload],
  );
  return <CatalogContext value={value}>{children}</CatalogContext>;
}
