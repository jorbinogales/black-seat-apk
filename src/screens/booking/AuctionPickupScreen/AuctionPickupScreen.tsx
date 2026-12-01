import dayjs from 'dayjs';
import { useState } from 'react';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { AuctionPickupForm, emptyAuctionPickup, validateAuctionPickup, type AuctionPickupValue } from '../../../blacksix/AuctionPickupForm/AuctionPickupForm';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { useLocale, useT } from '../../../i18n/locale';
import { getDayState } from '../../../mocks/availability';
import { todayFor } from '../data';
import { BookingTopBar, Lead, ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Recogida en subasta',
    lead: 'Con el código y el lote de tu compra, nuestro conductor retira el vehículo en el patio y lo lleva a la dirección que elijas.',
    errors: 'Revisa los campos marcados. Sin el código y el lote no podemos retirar el vehículo.',
    next: 'Continuar',
  },
  en: {
    title: 'Auction pickup',
    lead: 'With the pickup code and lot of your purchase, our driver collects the vehicle at the yard and delivers it to the address you choose.',
    errors: 'Check the highlighted fields. Without the code and the lot we cannot release the vehicle.',
    next: 'Continue',
  },
};

/** The values of the Towing booking BS-24120 (Copart Miami South, lot with leading zeros, code 0071). */
export const filledPickup: AuctionPickupValue = { auction: 'copart', yardId: 'copart-miami-south', lot: '05503318', code: '0071', date: dayjs('2026-11-30') };
/** A first attempt with mistakes: the lot is too short, the code is missing and no day is chosen. */
export const invalidPickup: AuctionPickupValue = { auction: 'copart', yardId: 'copart-miami-south', lot: '55033', code: '', date: null };

export interface AuctionPickupScreenProps {
  initial?: AuctionPickupValue;
  /** Shows validation messages from the start (story "Con errores"). */
  showErrors?: boolean;
}

/** Recogida en subasta (Towing): AuctionPickupForm with its own label for every identifier. Step 3 of 5 (Horario). */
export function AuctionPickupScreen({ initial, showErrors = false }: AuctionPickupScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const catalog = useCatalog();
  const today = todayFor(Boolean(nav.route.name));
  // In the app the customer types their own lot and code; the stories start from the filled example.
  const p = nav.route.params ?? {};
  const fromRoute: AuctionPickupValue | undefined = p.lot ? { auction: p.auction === 'iaa' ? 'iaa' : 'copart', yardId: p.yardId ?? '', lot: p.lot, code: p.code ?? '', date: p.date ? dayjs(p.date) : null } : undefined;
  const [value, setValue] = useState<AuctionPickupValue>(initial ?? fromRoute ?? (nav.route.name ? emptyAuctionPickup : filledPickup));
  const [submitted, setSubmitted] = useState(showErrors);
  const errors = submitted ? validateAuctionPickup(value, locale) : {};
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <ScreenRoot>
      <BookingTopBar title={t.title} step={2} />
      <ScreenBody sx={{ flex: 1 }}>
        <Lead>{t.lead}</Lead>
        {hasErrors && <InlineAlert severity="error">{t.errors}</InlineAlert>}
        <AuctionPickupForm value={value} onChange={setValue} yards={catalog.yards} errors={errors} start={today} today={today} getDayState={(d) => getDayState(d, 'towing')} />
      </ScreenBody>
      <BottomActionBar>
        <Button
          fullWidth
          onClick={() => {
            setSubmitted(true);
            if (Object.keys(validateAuctionPickup(value, locale)).length > 0) return;
            // Towing picks its day inside the form, so the flow skips the Schedule step.
            nav.go('payment-method', {
              ...nav.route.params,
              unit: 'towing',
              auction: value.auction!,
              yardId: value.yardId,
              lot: value.lot,
              code: value.code,
              date: value.date!.format('YYYY-MM-DD'),
            });
          }}
        >
          {t.next}
        </Button>
      </BottomActionBar>
    </ScreenRoot>
  );
}
