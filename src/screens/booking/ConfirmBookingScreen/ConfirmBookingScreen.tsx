import AddRounded from '@mui/icons-material/AddRounded';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { emptyConfirmValues, missingFields, recallConfirmValues, type ConfirmValues } from '../../../app/bookingModel';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { auctionLabel, formatDateLong } from '../../../blacksix/shared/format';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { Price } from '../../../components/data-display/Price/Price';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { CodeField } from '../../../components/fields/CodeField/CodeField';
import { TextField } from '../../../components/fields/TextField/TextField';
import { Card } from '../../../components/layout/Card/Card';
import { FilterChipGroup } from '../../../components/selection/FilterChip/FilterChip';
import { RadioGroup } from '../../../components/selection/Radio/Radio';
import { Select } from '../../../components/selection/Select/Select';
import { vehicleKinds } from '../../../domain/booking';
import { businessUnits, unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Confirmar',
    vehicle: 'Tu vehículo',
    kind: 'Tipo de vehículo',
    addDetails: 'Agregar detalles',
    details: 'Marca y modelo',
    detailsHint: 'Por ejemplo: Toyota Corolla 2019. Incluye el año.',
    center: 'Centro',
    where: { 'personal-washing': '¿Dónde lavamos tu auto?', towing: '¿Dónde entregamos el vehículo?' },
    street: 'Calle y número',
    city: 'Ciudad',
    zip: 'ZIP',
    auction: 'Recogida en la subasta',
    yard: 'Subasta',
    lot: 'Número de lote',
    code: 'Código de recogida',
    pay: 'Cómo pagas',
    card: 'Tarjeta',
    cardHint: 'Pagas ahora, en la siguiente pantalla, con pago seguro.',
    cash: 'Pagar en sitio',
    cashHint: 'Pagas en efectivo al profesional cuando llegue.',
    total: 'Total',
    priceFrom: 'El precio final puede variar según la distancia y el estado del vehículo.',
    confirm: 'Confirmar reserva',
    fixTitle: 'Falta un dato',
    fix: 'Completa los campos marcados para confirmar.',
    errKind: 'Elige el tipo de vehículo.',
    errRequired: 'Completa este campo.',
    errZip: 'Escribe 5 dígitos, por ejemplo 33166.',
  },
  en: {
    title: 'Confirm',
    vehicle: 'Your vehicle',
    kind: 'Vehicle type',
    addDetails: 'Add details',
    details: 'Make and model',
    detailsHint: 'For example: Toyota Corolla 2019. Include the year.',
    center: 'Center',
    where: { 'personal-washing': 'Where do we wash your car?', towing: 'Where do we deliver the vehicle?' },
    street: 'Street and number',
    city: 'City',
    zip: 'ZIP',
    auction: 'Auction pickup',
    yard: 'Auction',
    lot: 'Lot number',
    code: 'Pickup code',
    pay: 'How you pay',
    card: 'Card',
    cardHint: 'Pay now, on the next screen, with secure payment.',
    cash: 'Pay on site',
    cashHint: 'Pay the professional in cash when they arrive.',
    total: 'Total',
    priceFrom: 'The final price may vary with distance and vehicle condition.',
    confirm: 'Confirm booking',
    fixTitle: 'Something is missing',
    fix: 'Fill in the marked fields to confirm.',
    errKind: 'Choose the vehicle type.',
    errRequired: 'Fill in this field.',
    errZip: 'Enter 5 digits, for example 33166.',
  },
};

export interface ConfirmBookingScreenProps {
  /** unit, packageId, date, time. Defaults to the route params (steps 1 and 2). */
  params?: Record<string, string>;
  /** Prefill. Defaults to what the last booking used on this device. */
  initial?: ConfirmValues;
  /** App wiring: creates the booking. Called only when the required fields are filled. */
  onConfirm?: (values: ConfirmValues) => void;
  /** The booking is being created. */
  confirming?: boolean;
  /** Why the booking could not be created. */
  alert?: { title: string; message: string; action?: ReactNode };
  /** The API rejected the vehicle (year/make/model): opens "Agregar detalles" with this message. */
  vehicleError?: string;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
      {children}
    </Box>
  );
}

/**
 * Paso 3 de 3, one screen: vehicle type, where, (Towing) auction pickup, how to pay, total and "Confirmar reserva".
 * Everything the last booking used comes prefilled, so a returning customer only taps the button.
 */
export function ConfirmBookingScreen({ params: given, initial, onConfirm, confirming = false, alert, vehicleError }: ConfirmBookingScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const params = given ?? nav.route.params ?? {};
  const unit = businessUnits.find((u) => u === params.unit) ?? 'detailing';
  const catalog = useCatalog();
  const pkg = catalog.getPackage(params.packageId ?? '') ?? catalog.getPackagesForUnit(unit)[0];
  const centers = catalog.centers.filter((c) => c.units.includes(unit));
  const [v, setV] = useState<ConfirmValues>(() => {
    const start = initial ?? recallConfirmValues();
    // A remembered center that no longer offers this unit is dropped; a single center is chosen for you.
    const centerId = centers.some((c) => c.id === start.centerId) ? start.centerId : centers.length === 1 ? centers[0].id : '';
    return { ...emptyConfirmValues, ...start, centerId };
  });
  const [submitted, setSubmitted] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(Boolean(v.details));
  const set = (patch: Partial<ConfirmValues>) => setV((cur) => ({ ...cur, ...patch }));
  const setAddress = (patch: Partial<ConfirmValues['address']>) => setV((cur) => ({ ...cur, address: { ...cur.address, ...patch } }));

  const missing = missingFields({ unit, ...v });
  const err = (key: keyof typeof missing, message = t.errRequired) => (submitted && missing[key] ? message : undefined);
  const date = params.date ? formatDateLong(params.date, locale) : '';
  const time = params.time ? formatSlotTime(params.time, locale) : '';
  const center = centers.find((c) => c.id === v.centerId);
  const showDetails = detailsOpen || Boolean(vehicleError);

  const confirm = () => {
    setSubmitted(true);
    if (Object.values(missing).some(Boolean)) return;
    onConfirm?.(v);
  };

  return (
    <ScreenRoot>
      <BookingTopBar title={t.title} step={2} />
      <ScreenBody gap={7} sx={{ flex: 1 }}>
        {pkg && (
          <Card variant="filled">
            <Typography variant="label" component="p">
              {unitMeta[unit].name} · {pkg.name[locale]}
            </Typography>
            <Typography variant="body2" sx={{ color: bs.text.secondary, fontVariantNumeric: 'tabular-nums' }}>
              {date} · {time}
            </Typography>
          </Card>
        )}

        {alert && (
          <InlineAlert severity="error" title={alert.title} action={alert.action}>
            {alert.message}
          </InlineAlert>
        )}
        {submitted && !alert && Object.values(missing).some(Boolean) && (
          <InlineAlert severity="error" title={t.fixTitle}>
            {t.fix}
          </InlineAlert>
        )}

        <Section title={t.vehicle}>
          <FilterChipGroup
            selectionMode="single"
            label={t.kind}
            overflow="wrap"
            value={v.kind}
            onChange={(kind) => set({ kind })}
            options={vehicleKinds.map((k) => ({ value: k.value, label: k.label[locale] }))}
          />
          {err('kind', t.errKind) && (
            <Typography variant="caption" role="alert" sx={{ color: bs.status.danger.fg }}>
              {t.errKind}
            </Typography>
          )}
          {showDetails ? (
            <TextField label={t.details} optional value={v.details} onChange={(e) => set({ details: e.target.value })} helperText={vehicleError ? undefined : t.detailsHint} error={vehicleError} autoComplete="off" />
          ) : (
            <Box>
              <Button variant="quiet" size="sm" startIcon={<AddRounded />} onClick={() => setDetailsOpen(true)}>
                {t.addDetails}
              </Button>
            </Box>
          )}
        </Section>

        {unit === 'detailing' ? (
          <Section title={t.center}>
            {centers.length > 1 && <Select label={t.center} hideLabel value={v.centerId} onChange={(centerId) => set({ centerId })} options={centers.map((c) => ({ value: c.id, label: c.name }))} error={err('centerId')} />}
            {center && (
              <Box sx={{ display: 'flex', gap: 2, color: bs.text.secondary }}>
                <PlaceOutlined aria-hidden sx={{ fontSize: 20, mt: 0.25 }} />
                <Typography variant="body2">
                  {centers.length === 1 && `${center.name} · `}
                  {formatAddress(center.address)}
                </Typography>
              </Box>
            )}
          </Section>
        ) : (
          <Section title={t.where[unit]}>
            <TextField label={t.street} value={v.address.line1} onChange={(e) => setAddress({ line1: e.target.value })} error={err('line1')} autoComplete="street-address" />
            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 112px', gap: 3 }}>
              <TextField label={t.city} value={v.address.city} onChange={(e) => setAddress({ city: e.target.value })} error={err('city')} autoComplete="address-level2" />
              <TextField label={t.zip} value={v.address.zip} onChange={(e) => setAddress({ zip: e.target.value })} error={err('zip', t.errZip)} autoComplete="postal-code" slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 10 } }} />
            </Box>
          </Section>
        )}

        {unit === 'towing' && (
          <Section title={t.auction}>
            <Select label={t.yard} value={v.yardId} onChange={(yardId) => set({ yardId })} options={catalog.yards.map((y) => ({ value: y.id, label: `${auctionLabel[y.auction]} · ${y.name.replace(/^(Copart|IAA) /, '')}` }))} error={err('yardId')} />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
              <CodeField label={t.lot} value={v.lot} onChange={(lot) => set({ lot })} charset="alphanumeric" maxLength={20} error={err('lot')} />
              <CodeField label={t.code} value={v.code} onChange={(code) => set({ code })} charset="alphanumeric" maxLength={20} error={err('code')} />
            </Box>
          </Section>
        )}

        <RadioGroup
          label={t.pay}
          value={v.method}
          onChange={(method) => set({ method })}
          options={[
            { value: 'card', label: t.card, description: t.cardHint },
            { value: 'cash', label: t.cash, description: t.cashHint },
          ]}
        />
        {pkg?.priceFrom && (
          <Typography variant="caption" sx={{ color: bs.text.secondary }}>
            {t.priceFrom}
          </Typography>
        )}
      </ScreenBody>
      <BottomActionBar
        summary={
          pkg && (
            <Box>
              <Typography variant="caption" sx={{ color: bs.text.secondary, display: 'block' }}>
                {t.total}
              </Typography>
              <Price amount={pkg.price} from={pkg.priceFrom} size="lg" />
            </Box>
          )
        }
      >
        <Button loading={confirming} onClick={confirm}>
          {t.confirm}
        </Button>
      </BottomActionBar>
    </ScreenRoot>
  );
}
