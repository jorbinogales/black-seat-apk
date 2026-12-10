// Runnable checks for the booking body (the only place it is assembled). Run: `node scripts/booking-check.mjs`
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { parseVehicleDetails, toCreateBody, emptyConfirmValues } = await server.ssrLoadModule('/src/app/bookingModel.ts');

  assert.deepEqual(parseVehicleDetails('Toyota Corolla 2019'), { year: 2019, make: 'Toyota', model: 'Corolla' });
  assert.deepEqual(parseVehicleDetails('2022 Ford F-150'), { year: 2022, make: 'Ford', model: 'F-150' });
  assert.deepEqual(parseVehicleDetails(''), { year: undefined, make: undefined, model: undefined });

  const base = { ...emptyConfirmValues, unit: 'detailing', packageId: 'det-premium', date: '2026-12-14', time: '10:00', kind: 'suv', centerId: 'c-doral' };
  const det = toCreateBody(base);
  assert.equal(det.scheduledAt, '2026-12-14T15:00:00.000Z'); // 10:00 Miami (EST)
  assert.deepEqual(det.vehicle, { kind: 'suv' }); // nothing invented: see TODO(api)
  assert.equal(det.paymentMethod, 'cash');
  assert.equal(det.address, undefined);
  assert.deepEqual(toCreateBody({ ...base, details: 'Toyota RAV4 2022', method: 'card' }).vehicle, { kind: 'suv', year: 2022, make: 'Toyota', model: 'RAV4' });

  assert.equal(toCreateBody({ ...base, kind: null }), null);
  assert.equal(toCreateBody({ ...base, centerId: '' }), null);

  const address = { line1: ' 7845 NW 36th St ', city: 'Doral', zip: '33166' };
  const wash = toCreateBody({ ...base, unit: 'personal-washing', centerId: '', address });
  assert.deepEqual(wash.address, { line1: '7845 NW 36th St', city: 'Doral', state: 'FL', zip: '33166' });
  assert.equal(wash.centerId, undefined);
  assert.equal(toCreateBody({ ...base, unit: 'personal-washing', address: { ...address, zip: '331' } }), null);

  const tow = { ...base, unit: 'towing', address, yardId: 'copart-medley', lot: '04217753', code: '0093' };
  assert.deepEqual(toCreateBody(tow).auction, { yardId: 'copart-medley', lot: '04217753', code: '0093' });
  assert.equal(toCreateBody({ ...tow, code: '' }), null);

  console.log('booking-check: all assertions passed');
} finally {
  await server.close();
}
