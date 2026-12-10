import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import { firstOpening, getDayState, getSlots, miamiToday } from '../../../app/availability';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { AppointmentPicker, type AppointmentValue } from '../../../blacksix/AppointmentPicker/AppointmentPicker';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { Price } from '../../../components/data-display/Price/Price';
import { Card } from '../../../components/layout/Card/Card';
import { businessUnits, unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { BookingTopBar, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: { title: 'Cuándo', next: 'Continuar', nextHint: 'Elige un día y un horario para continuar.', none: 'No hay horarios en las próximas dos semanas. Escríbenos por WhatsApp desde Perfil › Ayuda.' },
  en: { title: 'When', next: 'Continue', nextHint: 'Pick a day and a time to continue.', none: 'There are no times in the next two weeks. Message us on WhatsApp from Profile › Help.' },
};

/** Paso 2 de 3: day chips and time slots, with the first opening already chosen. One tap on Continuar. */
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
  const ready = Boolean(value.day && value.time && pkg);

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
        {value.day ? (
          <AppointmentPicker value={value} onChange={onChange} start={today} today={today} getDayState={(d) => getDayState(d, unit)} slots={slots} durationMin={pkg?.durationMin} />
        ) : (
          <Typography variant="body1">{t.none}</Typography>
        )}
      </ScreenBody>
      <BottomActionBar>
        <Button fullWidth disabled={!ready} aria-describedby={ready ? undefined : 'schedule-hint'} onClick={() => pkg && value.day && value.time && nav.go('confirm-booking', { unit, packageId: pkg.id, date: value.day.format('YYYY-MM-DD'), time: value.time })}>
          {t.next}
        </Button>
        {!ready && value.day && (
          <Typography id="schedule-hint" variant="caption" component="p" sx={{ textAlign: 'center', mt: 2 }}>
            {t.nextHint}
          </Typography>
        )}
      </BottomActionBar>
    </ScreenRoot>
  );
}
