import InfoOutlined from '@mui/icons-material/InfoOutlined';
import MyLocationRounded from '@mui/icons-material/MyLocationRounded';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import type { LocationStatus } from '../../../app/geo';
import { useT } from '../../../i18n/locale';
import { visuallyHidden } from '../../../theme/a11y';
import { bs } from '../../../theme/theme';
import { radius, transition } from '../../../theme/tokens';
import { Button } from '../../actions/Button/Button';
import { Link } from '../../actions/Link/Link';
import { InlineAlert } from '../../feedback/InlineAlert/InlineAlert';
import { TextField } from '../../fields/TextField/TextField';
import { Card } from '../../layout/Card/Card';

/** What the form asks: the street line, the city and the ZIP, plus the pin when the address came from the map. */
export interface AddressValue {
  line1: string;
  city: string;
  zip: string;
  lat?: number;
  lng?: number;
}

export interface AddressSuggestion {
  id: string;
  label: string;
}

export interface AddressPickerProps {
  value: AddressValue;
  /** The person typed in a field. */
  onChange: (patch: Partial<AddressValue>) => void;
  /** Validation messages from the form. */
  /** Shown when no place was chosen yet. */
  error?: string;
  /** Where the permission and the fix are. */
  status: LocationStatus;
  /** "Usar mi ubicación". */
  onUseMyLocation: () => void;
  /** Opens the system location settings when the phone's location is off (Android app). */
  onTurnOnLocation?: () => void;
  /** The pin was moved and the street under it is being looked up. */
  resolving?: boolean;
  /** Map block (`OsmMap` with the center pin). Omit it and the form works alone. */
  map?: ReactNode;
  /** The map could not load (offline, no WebGL): shows a quiet notice, the form keeps working. */
  mapUnavailable?: boolean;
  /** Address search. Omit to hide it. */
  search?: {
    query: string;
    onQuery: (query: string) => void;
    results: AddressSuggestion[];
    /** The search request is running. */
    busy?: boolean;
    /** The search service did not answer. */
    failed?: boolean;
    onPick: (id: string) => void;
  };
}

const messages = {
  es: {
    searchLabel: 'Buscar otra dirección',
    searchPlaceholder: 'Calle, lugar o ZIP',
    results: 'Resultados de la búsqueda',
    found: (n: number) => (n === 1 ? '1 resultado' : `${n} resultados`),
    none: 'Sin resultados. Prueba con otra calle o mueve el mapa.',
    searchFailed: 'No pudimos buscar ahora. Mueve el mapa hasta tu dirección.',
    locating: 'Buscando tu ubicación…',
    offTitle: 'La ubicación del teléfono está apagada',
    off: 'Actívala para usar tu ubicación actual, o mueve el mapa hasta tu dirección.',
    turnOn: 'Activar ubicación',
    deniedTitle: 'Sin permiso de ubicación',
    denied: 'Para usar tu ubicación actual, actívala en los ajustes del teléfono. Mientras tanto, busca tu dirección o muévete en el mapa.',
    unavailableTitle: 'No pudimos obtener tu ubicación',
    unavailable: 'Busca tu dirección o muévete en el mapa.',
    useMine: 'Usar mi ubicación',
    current: 'Dirección elegida',
    resolving: 'Buscando la dirección…',
    moveHint: 'Mueve el mapa para colocar el pin en el lugar exacto.',
    noMap: 'El mapa no está disponible ahora. Busca tu dirección arriba.',
    credit: 'Mapa y búsqueda',
    copyright: '© OpenStreetMap contributors',
  },
  en: {
    searchLabel: 'Search another address',
    searchPlaceholder: 'Street, place or ZIP',
    results: 'Search results',
    found: (n: number) => (n === 1 ? '1 result' : `${n} results`),
    none: 'No results. Try another street or move the map.',
    searchFailed: "We couldn't search right now. Move the map to your address.",
    locating: 'Finding your location…',
    offTitle: "The phone's location is off",
    off: 'Turn it on to use your current location, or move the map to your address.',
    turnOn: 'Turn on location',
    deniedTitle: 'Location permission is off',
    denied: 'To use your current location, turn it on in the phone settings. Meanwhile, search for your address or move the map.',
    unavailableTitle: "We couldn't get your location",
    unavailable: 'Search for your address or move the map.',
    useMine: 'Use my location',
    current: 'Chosen address',
    resolving: 'Looking up the address…',
    moveHint: 'Move the map to put the pin on the exact spot.',
    noMap: 'The map is not available right now. Search for your address above.',
    credit: 'Map and search',
    copyright: '© OpenStreetMap contributors',
  },
};

/**
 * "¿Dónde?" for Personal Washing and Towing: the current location by default, a map to move the pin, a search for
 * another address. No typed fields: the map and the search are the only way in. Presentational: the app wires
 * the permission, the map and the geocoder (`ConnectedAddressPicker`).
 */
export function AddressPicker({ value, error, status, onUseMyLocation, onTurnOnLocation, resolving = false, map, mapUnavailable = false, search }: AddressPickerProps) {
  const t = useT(messages);
  const q = search?.query.trim() ?? '';
  const settled = search && q.length >= 3 && !search.busy;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {search && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label={t.searchLabel} placeholder={t.searchPlaceholder} value={search.query} onChange={(e) => search.onQuery(e.target.value)} startIcon={<SearchRounded aria-hidden />} clearable onClear={() => search.onQuery('')} autoComplete="off" slotProps={{ htmlInput: { enterKeyHint: 'search' } }} />
          {search.results.length > 0 && (
            <Box component="ul" aria-label={t.results} sx={{ listStyle: 'none', m: 0, p: 0, borderRadius: `${radius.lg}px`, border: `1px solid ${bs.border.subtle}`, backgroundColor: bs.surface.raised, overflow: 'hidden' }}>
              {search.results.map((r) => (
                <Box component="li" key={r.id} sx={{ '& + &': { borderTop: `1px solid ${bs.border.subtle}` } }}>
                  <ButtonBase
                    onClick={() => search.onPick(r.id)}
                    sx={{ width: '100%', minHeight: 48, px: 4, py: 2, gap: 3, justifyContent: 'flex-start', textAlign: 'left', font: 'inherit', color: bs.text.primary, transition: transition('background-color'), '@media (hover: hover)': { '&:hover': { backgroundColor: bs.action.hover } }, '&.Mui-focusVisible': { outline: `2px solid ${bs.focus.ring}`, outlineOffset: '-2px' } }}
                  >
                    <PlaceOutlined aria-hidden sx={{ fontSize: 20, color: bs.text.secondary, flexShrink: 0 }} />
                    <Typography variant="body2" component="span" sx={{ overflowWrap: 'anywhere' }}>
                      {r.label}
                    </Typography>
                  </ButtonBase>
                </Box>
              ))}
            </Box>
          )}
          {settled && !search.failed && search.results.length === 0 && (
            <Typography variant="caption" sx={{ color: bs.text.secondary }}>
              {t.none}
            </Typography>
          )}
          {search.failed && (
            <Typography variant="caption" role="alert" sx={{ color: bs.text.secondary }}>
              {t.searchFailed}
            </Typography>
          )}
          <Box component="span" role="status" aria-live="polite" sx={visuallyHidden}>
            {settled && search.results.length > 0 ? t.found(search.results.length) : ''}
          </Box>
        </Box>
      )}

      {map}
      {mapUnavailable && (
        <Typography variant="caption" role="status" sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', color: bs.text.secondary }}>
          <InfoOutlined aria-hidden sx={{ fontSize: 16, mt: '1px', flexShrink: 0 }} />
          {t.noMap}
        </Typography>
      )}

      <Box>
        <Button variant="secondary" size="md" startIcon={<MyLocationRounded />} loading={status === 'locating'} onClick={onUseMyLocation}>
          {status === 'locating' ? t.locating : t.useMine}
        </Button>
      </Box>

      {status === 'off' && (
        <InlineAlert
          severity="warning"
          title={t.offTitle}
          action={
            onTurnOnLocation && (
              <Button variant="quiet" size="sm" onClick={onTurnOnLocation}>
                {t.turnOn}
              </Button>
            )
          }
        >
          {t.off}
        </InlineAlert>
      )}
      {status === 'denied' && (
        <InlineAlert severity="warning" title={t.deniedTitle}>
          {t.denied}
        </InlineAlert>
      )}
      {status === 'unavailable' && (
        <InlineAlert severity="info" title={t.unavailableTitle}>
          {t.unavailable}
        </InlineAlert>
      )}

      {(value.line1 || resolving) && (
        <Card variant="filled">
          <Box sx={{ display: 'flex', gap: 3 }}>
            <PlaceOutlined aria-hidden sx={{ fontSize: 22, mt: '1px', flexShrink: 0 }} />
            <Box sx={{ minWidth: 0 }} aria-live="polite">
              <Typography variant="caption" component="p" sx={{ color: bs.text.secondary }}>
                {t.current}
              </Typography>
              {resolving ? (
                <Typography variant="body1">{t.resolving}</Typography>
              ) : (
                <Typography component="address" variant="body1" sx={{ fontStyle: 'normal', overflowWrap: 'anywhere' }}>
                  {value.line1}
                  <br />
                  {[value.city, value.zip].filter(Boolean).join(' · ')}
                </Typography>
              )}
              <Typography variant="caption" component="p" sx={{ color: bs.text.secondary, mt: 1 }}>
                {t.moveHint}
              </Typography>
            </Box>
          </Box>
        </Card>
      )}


      {error && (
        <Typography variant="caption" role="alert" sx={{ color: bs.status.danger.fg }}>
          {error}
        </Typography>
      )}

      {(search || map) && (
        <Typography variant="caption" sx={{ color: bs.text.secondary }}>
          {t.credit}:{' '}
          <Link variant="inline" size="sm" href="https://www.openstreetmap.org/copyright" external>
            {t.copyright}
          </Link>
        </Typography>
      )}
    </Box>
  );
}
