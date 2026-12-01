import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { AppointmentPicker, type AppointmentValue } from '../../../blacksix/AppointmentPicker/AppointmentPicker';
import { formatDuration } from '../../../blacksix/shared/format';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { Price } from '../../../components/data-display/Price/Price';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { SkeletonCard, SkeletonGroup } from '../../../components/feedback/Skeleton/Skeleton';
import { TextArea } from '../../../components/fields/TextArea/TextArea';
import { Card } from '../../../components/layout/Card/Card';
import { SegmentedControl } from '../../../components/navigation/SegmentedControl/SegmentedControl';
import { useLocale, useT } from '../../../i18n/locale';
import { getDayState, getSlots, mockSlotDay } from '../../../mocks/availability';
import { unitMeta } from '../../../domain/units';
import { Select } from '../../../components/selection/Select/Select';
import { bs } from '../../../theme/theme';
import { todayFor } from '../data';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Agendar',
    type: 'Tipo de servicio',
    center: 'En el centro',
    centerLabel: 'Centro',
    pickup: 'Recogida y entrega',
    centerHint: 'Llevas tu vehículo a nuestro centro y lo recoges al terminar.',
    pickupHint: 'Pasamos por tu vehículo y lo devolvemos al terminar. En el siguiente paso eliges la dirección.',
    washHint: 'Vamos a tu dirección. En el siguiente paso eliges dónde.',
    when: 'Fecha y hora',
    duration: 'Duración estimada',
    note: 'Nota para el equipo',
    noteHint: 'Opcional. Por ejemplo: una mancha en el asiento trasero o un rayón que quieras que revisemos.',
    notePlaceholder: 'Escribe aquí',
    next: 'Continuar',
    nextHint: 'Elige un día y un horario para continuar.',
    takenHint: 'Elige otro horario para continuar.',
    loading: 'Cargando el paquete',
    errorTitle: 'No pudimos cargar el paquete',
    errorBody: 'Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
  en: {
    title: 'Schedule',
    type: 'Service type',
    center: 'At the center',
    centerLabel: 'Center',
    pickup: 'Pickup and delivery',
    centerHint: 'You bring your vehicle to our center and collect it when we are done.',
    pickupHint: 'We pick up your vehicle and bring it back when done. You choose the address in the next step.',
    washHint: 'We come to your address. You choose where in the next step.',
    when: 'Date and time',
    duration: 'Estimated duration',
    note: 'Note for the team',
    noteHint: 'Optional. For example: a stain on the back seat or a scratch you want us to check.',
    notePlaceholder: 'Write here',
    next: 'Continue',
    nextHint: 'Pick a day and a time to continue.',
    takenHint: 'Choose another time to continue.',
    loading: 'Loading the package',
    errorTitle: "We couldn't load the package",
    errorBody: 'Check your connection and try again.',
    retry: 'Try again',
  },
};

type Mode = 'center' | 'pickup';

export interface ScheduleScreenProps {
  /** Starts with a day and time chosen (default) or empty. */
  empty?: boolean;
  /** The chosen slot was taken by someone else meanwhile: the data stays, the time must be changed. */
  slotTaken?: boolean;
}

/** Agendar (s31): service type, appointment picker with duration, and a note for the team. Step 3 of 5. */
export function ScheduleScreen({ empty = false, slotTaken = false }: ScheduleScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const params = nav.route.params ?? {};
  const unit = params.unit === 'personal-washing' ? 'personal-washing' : 'detailing';
  const catalog = useCatalog();
  // In the app the day is the real one and nothing is preselected; the stories keep the mock calendar and a chosen slot.
  const inApp = Boolean(nav.route.name);
  const today = todayFor(inApp);
  const pkg = catalog.getPackage(params.packageId ?? (unit === 'detailing' ? 'det-premium' : 'wash-complete'));
  // Defaults to the center picked on the service detail; changeable here.
  const unitCenters = catalog.centers.filter((c) => c.units.includes(unit));
  const [pickedCenter, setCenterId] = useState<string | undefined>(params.centerId);
  const center = unitCenters.find((c) => c.id === pickedCenter) ?? unitCenters[0];
  const centerId = center?.id ?? '';
  // The API books detailing at a center only (an address is not allowed), so the app offers no pickup mode there.
  const [mode, setMode] = useState<Mode>('center');
  const [value, setValue] = useState<AppointmentValue>(empty || inApp ? { day: null, time: null } : { day: mockSlotDay, time: '10:00' });
  const [takenTime, setTakenTime] = useState<string | null>(slotTaken ? '10:00' : null);
  const [note, setNote] = useState('');

  const slots = useMemo(() => {
    if (!value.day) return [];
    return getSlots(value.day, unit).map((s) => (s.value === takenTime ? { ...s, status: 'taken' as const } : s));
  }, [value.day, takenTime, unit]);

  const lost = Boolean(value.time) && value.time === takenTime;
  const ready = Boolean(value.day && value.time) && !lost;

  if (!pkg || (unit === 'detailing' && !center)) {
    return (
      <ScreenRoot>
        <BookingTopBar title={t.title} step={2} />
        <ScreenBody sx={{ flex: 1 }}>
          {catalog.status === 'error' ? (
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
          ) : (
            <SkeletonGroup label={t.loading}>
              <SkeletonCard />
            </SkeletonGroup>
          )}
        </ScreenBody>
      </ScreenRoot>
    );
  }

  return (
    <ScreenRoot>
      <BookingTopBar title={t.title} step={2} />
      <ScreenBody gap={6} sx={{ flex: 1 }}>
        <Card variant="filled">
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="label" component="p">
                {unitMeta[unit].name} {pkg.name[locale]}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: bs.text.secondary }}>
                <ScheduleOutlined aria-hidden sx={{ fontSize: 18 }} />
                <Typography variant="body2" component="p">
                  {t.duration}: {formatDuration(pkg.durationMin)}
                </Typography>
              </Box>
            </Box>
            <Price amount={pkg.price} size="lg" />
          </Box>
        </Card>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {unit === 'detailing' && !inApp && (
            <>
              <Typography variant="h4" component="h2">
                {t.type}
              </Typography>
              <SegmentedControl<Mode>
                fullWidth
                label={t.type}
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'center', label: t.center },
                  { value: 'pickup', label: t.pickup },
                ]}
              />
            </>
          )}
          {unit === 'detailing' && mode === 'center' && (
            <Select label={t.centerLabel} value={centerId} onChange={setCenterId} options={unitCenters.map((c) => ({ value: c.id, label: c.name }))} />
          )}
          <Box sx={{ display: 'flex', gap: 2, color: bs.text.secondary }}>
            <PlaceOutlined aria-hidden sx={{ fontSize: 20, mt: 0.25 }} />
            <Typography variant="body2" component="p">
              {unit === 'personal-washing' ? (
                t.washHint
              ) : mode === 'center' && center ? (
                <>
                  {formatAddress(center.address)}. {t.centerHint}
                </>
              ) : (
                t.pickupHint
              )}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Typography variant="h4" component="h2">
            {t.when}
          </Typography>
          <AppointmentPicker
            value={value}
            onChange={(next) => {
              if (next.day?.format('YYYY-MM-DD') !== value.day?.format('YYYY-MM-DD')) setTakenTime(null);
              setValue(next);
            }}
            start={today}
            today={today}
            getDayState={(d) => getDayState(d, unit)}
            slots={slots}
            durationMin={pkg.durationMin}
            showCalendar
          />
        </Box>

        <TextArea label={t.note} optional value={note} onChange={(e) => setNote(e.target.value)} maxLength={240} helperText={t.noteHint} placeholder={t.notePlaceholder} minRows={3} />
      </ScreenBody>
      <BottomActionBar>
        {!ready && (
          <Typography variant="caption" component="p" sx={{ color: bs.text.secondary, textAlign: 'center', mb: 2 }}>
            {lost ? t.takenHint : t.nextHint}
          </Typography>
        )}
        <Button
          fullWidth
          disabled={!ready}
          onClick={() => {
            const chosen = { ...params, unit, centerId, packageId: pkg.id, mode: unit === 'detailing' ? mode : 'pickup', date: value.day!.format('YYYY-MM-DD'), time: value.time!, ...(note.trim() && { notes: note.trim() }) };
            // At the center there is no address to choose; Personal Washing and pickup/delivery go to the address step.
            nav.go(chosen.mode === 'center' ? 'payment-method' : 'pickup-address', chosen);
          }}
        >
          {t.next}
        </Button>
      </BottomActionBar>
    </ScreenRoot>
  );
}
