import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { useNav } from '../../../app/nav';
import { PaymentPanel } from '../../../blacksix/PaymentPanel/PaymentPanel';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import type { BookingDetail } from '../../../domain/booking';
import { formatMoney } from '../../../i18n/format';
import { useLocale, useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { getPaymentMethod } from '../../../mocks/catalog';
import { ScreenBody, ScreenRoot } from '../ui';

const messages = {
  es: { title: (ref: string) => `Pagar ${ref}`, payNow: (amount: string) => `Pagar ${amount}`, later: 'Pagar después' },
  en: { title: (ref: string) => `Pay ${ref}`, payNow: (amount: string) => `Pay ${amount}`, later: 'Pay later' },
};

const card = { ...getPaymentMethod('pm-card'), detail: undefined };

export interface PaymentScreenProps {
  /** Storybook falls back to the mock BS-24117. */
  booking?: BookingDetail;
  /** The provider's secure card fields (Stripe PaymentElement). Without them the panel shows where they mount. */
  secureFields?: ReactNode;
  alert?: { title?: string; message: string; severity?: 'error' | 'info'; action?: ReactNode };
  /** Paying in progress, or not possible yet (fields loading). */
  paying?: boolean;
  disabled?: boolean;
  onPay?: () => void;
  /** "Pagar después": the booking stays in Reservas with "Pagar". */
  onLater?: () => void;
}

/** Pago con tarjeta: the only screen after "Confirmar reserva" when paying by card. Card fields belong to Stripe. */
export function PaymentScreen({ booking, secureFields, alert, paying = false, disabled = false, onPay, onLater }: PaymentScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const b = booking ?? getBookingDetail('BS-24117');
  const later = onLater ?? (() => nav.reset('bookings'));
  return (
    <ScreenRoot>
      <TopBar title={t.title(b.id)} onBack={later} />
      <ScreenBody sx={{ flex: 1 }}>
        {alert && (
          <InlineAlert severity={alert.severity ?? 'error'} title={alert.title} action={alert.action}>
            {alert.message}
          </InlineAlert>
        )}
        <PaymentPanel methods={[card]} value={card.id} lines={b.lines} total={b.total} status={b.payment.status} secureFields={secureFields} />
      </ScreenBody>
      <BottomActionBar>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
          <Button fullWidth loading={paying} disabled={disabled} startIcon={<LockOutlined />} onClick={onPay}>
            {t.payNow(formatMoney(b.total, locale))}
          </Button>
          <Button variant="quiet" fullWidth disabled={paying} onClick={later}>
            {t.later}
          </Button>
        </Box>
      </BottomActionBar>
    </ScreenRoot>
  );
}
