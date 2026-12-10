import { useState } from 'react';
import type { ConnectedAddressPickerProps } from '../../../app/ConnectedAddressPicker';
import { MapCanvas } from '../MapCanvas/MapCanvas';
import { AddressPicker, type AddressPickerProps } from './AddressPicker';

/**
 * Storybook stand-in for `ConnectedAddressPicker`: same look, a drawn map (`MapCanvas`) and a fixed list of search results,
 * so stories never ask for the location or call the network. Props override the defaults, e.g. `status="denied"`.
 */
export function StaticAddressPicker({ value, onChange, errors, ...over }: ConnectedAddressPickerProps & Partial<Omit<AddressPickerProps, 'value' | 'onChange' | 'errors'>>) {
  const [query, setQuery] = useState('');
  return (
    <AddressPicker
      value={value}
      onChange={onChange}
      errors={errors}
      status="ready"
      onUseMyLocation={() => onChange({ line1: '7845 NW 36th St', city: 'Doral', zip: '33166' })}
      map={<MapCanvas label="Mapa" ratio={1.3} seed={5} pins={[{ id: 'pin', kind: 'address', x: 50, y: 62, label: value.line1 || 'Pin' }]} userLocation={{ x: 30, y: 70 }} />}
      search={{
        query,
        onQuery: setQuery,
        results: query.trim().length >= 3 ? [{ id: 'a', label: '8890 NW 26th St, Doral, Florida' }, { id: 'b', label: 'NW 26th Street, Doral, Florida' }] : [],
        onPick: (id) => {
          onChange({ line1: id === 'a' ? '8890 NW 26th St' : 'NW 26th Street', city: 'Doral', zip: '33172' });
          setQuery('');
        },
      }}
      {...over}
    />
  );
}
