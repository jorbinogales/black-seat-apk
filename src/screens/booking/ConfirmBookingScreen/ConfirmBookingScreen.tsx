import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { emptyConfirmValues, missingFields, recallConfirmValues, type ConfirmValues } from '../../../app/bookingModel';
import { useCatalog } from '../../../app/catalog';
import { ConnectedAddressPicker, type ConnectedAddressPickerProps } from '../../../app/ConnectedAddressPicker';
import { useNav } from '../../../app/nav';
import { formatDateLong } from '../../../blacksix/shared/format';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { Price } from '../../../components/data-display/Price/Price';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { PhotoField } from '../../../components/fields/PhotoField/PhotoField';
import { Card } from '../../../components/layout/Card/Card';
import { RadioGroup } from '../../../components/selection/Radio/Radio';
import { Select } from '../../../components/selection/Select/Select';
import { businessUnits, unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Confirmar',
    titles: ['Tu vehículo', 'Ubicación', 'Cómo pagas'],
    next: 'Continuar',
    now: 'Ahora mismo, lo antes posible',
    vehicle: 'Tu vehículo',
    photo: 'Foto del vehículo',
    photoHint: 'Que se vea completo. Guardamos la última para tu próxima reserva.',
    center: 'Centro',
    where: { 'personal-washing': '¿Dónde lavamos tu auto?', towing: '¿Dónde entregamos el vehículo?' },
    pay: 'Cómo pagas',
    card: 'Tarjeta',
    cardHint: 'Pagas ahora, en la siguiente pantalla, con pago seguro.',
    cash: 'Pagar en sitio',
    cashHint: 'Pagas en efectivo al profesional cuando llegue.',
    total: 'Total',
    priceFrom: 'El precio final puede variar según la distancia y el estado del vehículo.',
    confirm: 'Confirmar reserva',
    fixTitle: 'Falta un dato',
    fix: 'Completa los campos marcados para continuar.',
    errPhoto: 'Toma una foto del vehículo.',
    errRequired: 'Completa este campo.',
    errPlace: 'Elige en el mapa dónde te atendemos.',
  },
  en: {
    title: 'Confirm',
    titles: ['Your vehicle', 'Location', 'How you pay'],
    next: 'Continue',
    now: 'Right now, as soon as possible',
    vehicle: 'Your vehicle',
    photo: 'Vehicle photo',
    photoHint: 'Show the whole vehicle. We keep the last one for your next booking.',
    center: 'Center',
    where: { 'personal-washing': 'Where do we wash your car?', towing: 'Where do we deliver the vehicle?' },
    pay: 'How you pay',
    card: 'Card',
    cardHint: 'Pay now, on the next screen, with secure payment.',
    cash: 'Pay on site',
    cashHint: 'Pay the professional in cash when they arrive.',
    total: 'Total',
    priceFrom: 'The final price may vary with distance and vehicle condition.',
    confirm: 'Confirm booking',
    fixTitle: 'Something is missing',
    fix: 'Fill in the marked fields to continue.',
    errPhoto: 'Take a photo of the vehicle.',
    errRequired: 'Fill in this field.',
    errPlace: 'Choose on the map where we should go.',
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
  /** The address block. The app uses the one wired to the phone's location and the OpenStreetMap services; stories swap it for a static one. */
  addressPicker?: ComponentType<ConnectedAddressPickerProps>;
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

/** Sub-steps of this screen, after Paquete and Cuándo: the photo, then where, then how to pay and confirm. */
const parts = [['photo'], ['centerId', 'line1'], []] as const;

/**
 * Pasos 3, 4 y 5: the vehicle photo, then where (map or center), then how to pay, total and "Confirmar reserva".
 * One route with an inner step, so going back keeps what was filled in.
 * Everything the last booking used comes prefilled, so a returning customer only taps the button.
 */
export function ConfirmBookingScreen({ params: given, initial, onConfirm, confirming = false, alert, addressPicker: AddressPicker = ConnectedAddressPicker }: ConfirmBookingScreenProps) {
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
  const [part, setPart] = useState(0);
  const prev = () => (setSubmitted(false), setPart((p) => p - 1));
  // Android back walks the inner steps before leaving the screen.
  useEffect(() => {
    if (part === 0) return;
    const w = window as Window & { bsBack?: () => boolean };
    const outer = w.bsBack;
    w.bsBack = () => (prev(), true);
    return () => {
      w.bsBack = outer;
    };
  }, [part]);
  const set = (patch: Partial<ConfirmValues>) => setV((cur) => ({ ...cur, ...patch }));
  /** Fields, coordinates, or both; `undefined` removes a coordinate. */
  const setAddress = (patch: Partial<ConfirmValues['address']>) => setV((cur) => ({ ...cur, address: { ...cur.address, ...patch } }));

  const missing = missingFields({ unit, ...v });
  const err = (key: keyof typeof missing, message = t.errRequired) => (submitted && missing[key] ? message : undefined);
  const date = params.date ? formatDateLong(params.date, locale) : '';
  const time = params.time ? formatSlotTime(params.time, locale) : '';
  const center = centers.find((c) => c.id === v.centerId);

  const partMissing = parts[part].some((k) => missing[k as keyof typeof missing]);
  const confirm = () => {
    setSubmitted(true);
    if (part < 2) {
      if (partMissing) return;
      setSubmitted(false);
      return setPart(part + 1);
    }
    if (Object.values(missing).some(Boolean)) return;
    onConfirm?.(v);
  };

  return (
    <ScreenRoot>
      <BookingTopBar title={t.titles[part]} step={(part + 2) as 2 | 3 | 4} onBack={part > 0 ? prev : undefined} />
      <ScreenBody gap={7} sx={{ flex: 1 }}>
        {pkg && (
          <Card variant="filled">
            <Typography variant="label" component="p">
              {unitMeta[unit].name} · {pkg.name[locale]}
            </Typography>
            <Typography variant="body2" sx={{ color: bs.text.secondary, fontVariantNumeric: 'tabular-nums' }}>
              {params.when === 'now' ? t.now : `${date} · ${time}`}
            </Typography>
          </Card>
        )}

        {alert && (
          <InlineAlert severity="error" title={alert.title} action={alert.action}>
            {alert.message}
          </InlineAlert>
        )}
        {submitted && !alert && partMissing && (
          <InlineAlert severity="error" title={t.fixTitle}>
            {t.fix}
          </InlineAlert>
        )}

        {part === 0 && (
        <Section title={t.vehicle}>
          <PhotoField label={t.photo} hint={t.photoHint} value={v.photo} onChange={(photo) => set({ photo })} error={err('photo', t.errPhoto)} />
        </Section>
        )}

        {part === 1 && (unit === 'detailing' ? (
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
            <AddressPicker value={v.address} onChange={setAddress} error={err('line1', t.errPlace)} />
          </Section>
        ))}

        {part === 2 && (
        <RadioGroup
          label={t.pay}
          value={v.method}
          onChange={(method) => set({ method })}
          options={[
            { value: 'card', label: t.card, description: t.cardHint },
            { value: 'cash', label: t.cash, description: t.cashHint },
          ]}
        />
        )}
        {part === 2 && pkg?.priceFrom && (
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
          {part < 2 ? t.next : t.confirm}
        </Button>
      </BottomActionBar>
    </ScreenRoot>
  );
}
