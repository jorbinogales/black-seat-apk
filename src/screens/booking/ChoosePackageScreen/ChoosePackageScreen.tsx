import Box from '@mui/material/Box';
import { useState } from 'react';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { PackageCard } from '../../../blacksix/PackageCard/PackageCard';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { SkeletonCard, SkeletonGroup } from '../../../components/feedback/Skeleton/Skeleton';
import { businessUnits, unitMeta, type BusinessUnit } from '../../../domain/units';
import { useT } from '../../../i18n/locale';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: {
    title: (unit: string) => `Reservar ${unit}`,
    group: 'Paquetes',
    next: 'Continuar',
    loading: 'Cargando paquetes',
    errorTitle: 'No pudimos cargar los paquetes',
    errorBody: 'Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
  en: {
    title: (unit: string) => `Book ${unit}`,
    group: 'Packages',
    next: 'Continue',
    loading: 'Loading packages',
    errorTitle: "We couldn't load the packages",
    errorBody: 'Check your connection and try again.',
    retry: 'Try again',
  },
};

export interface ChoosePackageScreenProps {
  /** Business unit whose packages are listed. Defaults to the `unit` route param, then Detailing. */
  unit?: BusinessUnit;
}

/** Paso 1 de 3: the unit's packages from the catalog, the most chosen (or the first) already selected. One tap on Continuar. */
export function ChoosePackageScreen({ unit }: ChoosePackageScreenProps) {
  const t = useT(messages);
  const nav = useNav();
  const params = nav.route.params ?? {};
  const unitId = unit ?? businessUnits.find((u) => u === params.unit) ?? 'detailing';
  const catalog = useCatalog();
  const packages = catalog.getPackagesForUnit(unitId);
  const [picked, setPicked] = useState<string>();
  const selected = packages.find((p) => p.id === picked) ?? packages.find((p) => p.popular) ?? packages[0];

  return (
    <ScreenRoot>
      <BookingTopBar title={t.title(unitMeta[unitId].name)} step={0} />
      <ScreenBody sx={{ flex: 1 }}>
        {catalog.status === 'loading' && (
          <SkeletonGroup label={t.loading}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <SkeletonCard />
              <SkeletonCard />
            </Box>
          </SkeletonGroup>
        )}
        {catalog.status === 'error' && (
          <InlineAlert
            severity="error"
            title={t.errorTitle}
            action={
              <Button variant="quiet" size="sm" onClick={catalog.reload}>
                {t.retry}
              </Button>
            }
          >
            {t.errorBody}
          </InlineAlert>
        )}
        {catalog.status === 'ready' && (
          <Box role="group" aria-label={t.group} sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {packages.map((p) => (
              <PackageCard key={p.id} pkg={p} selected={p.id === selected?.id} onSelect={setPicked} />
            ))}
          </Box>
        )}
      </ScreenBody>
      <BottomActionBar>
        <Button fullWidth disabled={!selected} onClick={() => selected && nav.go('schedule', { unit: unitId, packageId: selected.id })}>
          {t.next}
        </Button>
      </BottomActionBar>
    </ScreenRoot>
  );
}
