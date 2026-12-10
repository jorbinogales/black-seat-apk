import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import { firstOpening, getDayState, getSlots, miamiToday, openNow } from '../../../app/availability';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { AppointmentPicker, type AppointmentValue } from '../../../blacksix/AppointmentPicker/AppointmentPicker';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { Price } from '../../../components/data-display/Price/Price';
import { Card } from '../../../components/layout/Card/Card';
import { SegmentedControl } from '../../../components/navigation/SegmentedControl/SegmentedControl';
import { businessUnits, unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: { mode: 'Cuándo quieres el servicio', now: 'Ahora mismo', later: 'Programar', nowText: 'Te atendemos lo antes posible, hoy.', closed: 'Ahora no estamos atendiendo. Programa una fecha y hora.', title: 'Cuándo', next: 'Continuar', nextHint: 'Elige un día y un horario para continuar.', none: 'No hay horarios en las próximas dos semanas. Escríbenos por WhatsApp desde Perfil › Ayuda.' },
  en: { mode: 'When do you want the service', now: 'Right now', later: 'Schedule', nowText: 'We will serve you as soon as possible, today.', closed: "We're not open right now. Schedule a date and time.", title: 'When', next: 'Continue', nextHint: 'Pick a day and a time to continue.', none: 'There are no times in the next two weeks. Message us on WhatsApp from Profile › Help.' },
};

/** Paso 2 de 3: "Ahora mismo" (default when open) or "Programar" with day chips and time slots. One tap on Continuar. */
export function ScheduleScreen() {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const params = nav.route.params ?? {};
  const unit = businessUnits.find((u) => u === params.unit) ?? 'detailing';
  const catalog = useCatalog();
  const pkg = catalog.getPackage(params.packageId ?? '') ?? catalog.getPackagesForUnit(unit)[0];
  const today = useMemo(miamiToday, []);
  const [value, setValue] = useState<AppointmentValue>(() => firstOpening(unit, today) ?? { day: null, time: null });
  const slots = useMemo(() => (value.day ? getSlots(value.day, unit) : []), [value.day, unit]);
  // Changing day keeps the time only if that day offers it; otherwise the first slot of the new day.
  const onChange = (next: AppointmentValue) => {
    const daySlots = next.day ? getSlots(next.day, unit) : [];
    setValue({ day: next.day, time: daySlots.some((s) => s.value === next.time) ? next.time : (daySlots[0]?.value ?? null) });
  };
  // Re-checked on every render: a screen left open can cross closing time.
  const now = openNow(unit);
  const [mode, setMode] = useState<'now' | 'later'>(() => (openNow(unit) ? 'now' : 'later'));
  const asap = mode === 'now' && now;
  const ready = Boolean(pkg && (asap || (mode === 'later' && value.day && value.time)));
  const next = () => {
    if (!pkg) return;
    if (asap) return nav.go('confirm-booking', { unit, packageId: pkg.id, date: now.date, time: now.time, when: 'now' });
    if (value.day && value.time) nav.go('confirm-booking', { unit, packageId: pkg.id, date: value.day.format('YYYY-MM-DD'), time: value.time });
  };

  return (
    <ScreenRoot>
      <BookingTopBar title={t.title} step={1} />
      <ScreenBody gap={6} sx={{ flex: 1 }}>
        {pkg && (
          <Card variant="filled">
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
              <Typography variant="label" component="p">
                {unitMeta[unit].name} · {pkg.name[locale]}
              </Typography>
              <Price amount={pkg.price} from={pkg.priceFrom} size="lg" />
            </Box>
          </Card>
        )}
        <SegmentedControl
          label={t.mode}
          fullWidth
          value={mode}
          onChange={setMode}
          options={[
            { value: 'now', label: t.now, disabled: !now },
            { value: 'later', label: t.later },
          ]}
        />
        {mode === 'now' ? (
          <Typography variant="body1" sx={{ color: bs.text.secondary }}>
            {now ? t.nowText : t.closed}
          </Typography>
        ) : value.day ? (
          <AppointmentPicker value={value} onChange={onChange} start={today} today={today} getDayState={(d) => getDayState(d, unit)} slots={slots} durationMin={pkg?.durationMin} />
        ) : (
          <Typography variant="body1">{t.none}</Typography>
        )}
      </ScreenBody>
      <BottomActionBar>
        <Button fullWidth disabled={!ready} aria-describedby={ready ? undefined : 'schedule-hint'} onClick={next}>
          {t.next}
        </Button>
        {!ready && mode === 'later' && value.day && (
          <Typography id="schedule-hint" variant="caption" component="p" sx={{ textAlign: 'center', mt: 2 }}>
            {t.nextHint}
          </Typography>
        )}
      </BottomActionBar>
    </ScreenRoot>
  );
}
