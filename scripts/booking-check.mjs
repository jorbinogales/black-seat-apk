// Runnable checks for the booking body (the only place it is assembled). Run: `node scripts/booking-check.mjs`
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { toCreateBody, emptyConfirmValues, missingFields } = await server.ssrLoadModule('/src/app/bookingModel.ts');
  const { fitWithin } = await server.ssrLoadModule('/src/app/vehiclePhoto.ts');
  const { parsePhotonFeature, formatDistance, formatDuration, mapsLink } = await server.ssrLoadModule('/src/app/osm.ts');
  const { distanceM } = await server.ssrLoadModule('/src/app/ConnectedAddressPicker.tsx');

  // Photo compression: longest side ≤ 1280, ratio kept, never enlarged.
  assert.deepEqual(fitWithin(4000, 3000), { width: 1280, height: 960 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 960, height: 1280 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });

  // Geocoder results → form fields.
  const house = parsePhotonFeature({ geometry: { coordinates: [-80.3406, 25.8103] }, properties: { osm_type: 'N', osm_id: 7, housenumber: '7845', street: 'Northwest 36th Street', city: 'Doral', state: 'Florida', postcode: '33166' } });
  assert.deepEqual([house.line1, house.city, house.zip, house.lat, house.lng, house.id], ['7845 Northwest 36th Street', 'Doral', '33166', 25.8103, -80.3406, 'N7']);
  const street = parsePhotonFeature({ geometry: { coordinates: [-80.34, 25.81] }, properties: { osm_type: 'W', osm_id: 9, name: 'Northwest 36th Street', county: 'Miami-Dade' } });
  assert.deepEqual([street.line1, street.city, street.zip, street.label], ['Northwest 36th Street', 'Miami-Dade', '', 'Northwest 36th Street, Miami-Dade']);

  // Route text and map links.
  assert.equal(formatDistance(9100), '5.7 mi');
  assert.equal(formatDistance(40000), '25 mi');
  assert.equal(formatDuration(960), '16 min');
  assert.equal(formatDuration(3900), '1 h 05 min');
  assert.match(mapsLink({ lat: 25.8, lng: -80.3 }, 'Black Seat', { lat: 25.9, lng: -80.2 }), /^https:\/\/www\.openstreetmap\.org\/directions\?.*25\.9%2C-80\.2%3B25\.8%2C-80\.3$/);
  assert.ok(Math.abs(distanceM({ lat: 25.76, lng: -80.19 }, { lat: 25.76, lng: -80.18 }) - 1005) < 10); // 0.01° of longitude at Miami ≈ 1 km
  assert.ok(distanceM({ lat: 25.76, lng: -80.19 }, { lat: 25.76, lng: -80.19 }) < 1);

  const photo = 'data:image/jpeg;base64,/9j/4AAQ';
  const base = { ...emptyConfirmValues, unit: 'detailing', packageId: 'det-premium', date: '2026-12-14', time: '10:00', photo, centerId: 'c-doral' };
  const det = toCreateBody(base);
  assert.equal(det.scheduledAt, '2026-12-14T15:00:00.000Z'); // 10:00 Miami (EST)
  assert.equal(det.vehiclePhoto, photo);
  assert.equal(det.vehicle, undefined); // the photo replaces the vehicle data: see TODO(api)
  assert.equal(det.paymentMethod, 'cash');
  assert.equal(det.address, undefined);

  assert.equal(missingFields(base).photo, false);
  assert.equal(toCreateBody({ ...base, photo: '' }), null); // the photo is required
  assert.equal(toCreateBody({ ...base, centerId: '' }), null);

  const address = { line1: ' 7845 NW 36th St ', city: 'Doral', zip: '33166' };
  const wash = toCreateBody({ ...base, unit: 'personal-washing', centerId: '', address });
  assert.deepEqual(wash.address, { line1: '7845 NW 36th St', city: 'Doral', state: 'FL', zip: '33166' }); // no coordinates unless the pin gave them
  assert.deepEqual(toCreateBody({ ...base, unit: 'personal-washing', centerId: '', address: { ...address, lat: 25.8103, lng: -80.3406 } }).address.lat, 25.8103);
  assert.equal(wash.centerId, undefined);
  assert.equal(toCreateBody({ ...base, unit: 'personal-washing', address: { ...address, line1: '' } }), null); // map-only: no place chosen yet

  const tow = { ...base, unit: 'towing', address, yardId: 'copart-medley', lot: '04217753', code: '0093' };
  assert.deepEqual(toCreateBody(tow).auction, { yardId: 'copart-medley', lot: '04217753', code: '0093' });
  assert.equal(toCreateBody({ ...tow, code: '' }), null);

  console.log('booking-check: all assertions passed');
} finally {
  await server.close();
}
