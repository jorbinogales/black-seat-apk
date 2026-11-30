import AddRounded from '@mui/icons-material/AddRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import BoltOutlined from '@mui/icons-material/BoltOutlined';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EventRepeatOutlined from '@mui/icons-material/EventRepeatOutlined';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import RemoveRounded from '@mui/icons-material/RemoveRounded';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useId, useState } from 'react';
import { BlackSeatMark } from '../brand/BlackSeatMark';
import { Button } from '../components/actions/Button/Button';
import { IconButton } from '../components/actions/IconButton/IconButton';
import { Price } from '../components/data-display/Price/Price';
import { Tag } from '../components/data-display/Tag/Tag';
import { Switch } from '../components/selection/Switch/Switch';
import { formatMoney } from '../i18n/format';
import { useLocale, useT } from '../i18n/locale';
import { getPackage, vipBenefits, vipPlans } from '../prototype/data';
import { SchemeScope } from '../theme/SchemeScope';
import { bs } from '../theme/theme';
import { layout, radius } from '../theme/tokens';
import { Faq } from './Home';
import { APP, Band, Eyebrow, gutters, poster, PosterTitle, SiteFooter, SiteShell, Stripes } from './shared';

const JOIN = `${APP}#/c/vip`;
const DISCOUNT = 0.1;
const icons = { priority: BoltOutlined, discount: LocalOfferOutlined, bins: DeleteOutlineRounded, reschedule: EventRepeatOutlined };

/** Typical package per unit for the calculator (the most chosen one) and the bin cleaning that VIP includes. */
const typical = { detailing: getPackage('det-premium'), towing: getPackage('tow-local'), washing: getPackage('pw-driveway') };
const bins = getPackage('pw-bins');
const yearlyPerMonth = Math.round(vipPlans.yearly / 12);

const messages = {
  es: {
    eyebrow: 'Black Seat VIP · Carolina del Norte',
    title: 'Primero en la fila.',
    lead: 'Una membresía para quienes usan Black Seat seguido: tu cita entra primero cuando el día está lleno, pagas 10 % menos en todo y tus botes de basura quedan limpios cada mes.',
    from: (p: string) => `Desde ${p} al mes con el plan anual.`,
    join: 'Hacerme VIP',
    calc: 'Calcular mi ahorro',
    cardMember: 'Miembro',
    cardCity: 'Charlotte · Raleigh',
    perMonth: '/ mes',
    benefitsTitle: 'Lo que cambia siendo VIP',
    benefitsLead: 'Cuatro ventajas que se aplican solas: no hay cupones ni códigos.',
    benefitMore: {
      priority: 'Cuando la agenda de un día está completa, los miembros VIP siguen viendo horarios. Si hay un profesional libre, tu reserva entra antes que las demás.',
      discount: 'El descuento se aplica solo en el resumen de pago, en Detailing, Towing y Personal Washing, también en larga distancia.',
      bins: 'Una limpieza a presión de hasta 3 botes cada mes, el día después de la recogida. Sin pagar los $35 de cada visita.',
      reschedule: 'Mueve tu cita sin costo hasta 2 horas antes. Sin membresía, el límite es 24 horas.',
    } as Record<string, string>,
    calcTitle: '¿Te conviene?',
    calcLead: 'Indica cuánto usas Black Seat en un año y compara. Calculamos con el plan anual y los precios de referencia.',
    calcInputs: 'Tu uso en un año',
    rowDetailing: 'Detailing Premium',
    rowTowing: 'Recogidas en subasta',
    rowWashing: 'Lavado de entrada y aceras',
    each: (p: string) => `${p} cada uno`,
    less: (l: string) => `Uno menos: ${l}`,
    more: (l: string) => `Uno más: ${l}`,
    binsLabel: 'Lavado de botes cada mes',
    binsHint: (p: string) => `${p} por visita si lo pagas aparte`,
    without: 'Sin VIP',
    with: 'Con VIP',
    withNote: 'Incluye la membresía anual',
    save: 'Ahorras al año',
    noSave: 'Con este uso todavía no compensa',
    noSaveHint: (p: string) => `La limpieza mensual de botes paga el plan por sí sola. Solo con el 10 %, compensa a partir de ${p} al año en servicios.`,
    breakdown: 'Cómo lo calculamos',
    bServices: 'Servicios a precio normal',
    bBins: 'Botes, 12 visitas',
    bDiscount: 'Descuento VIP del 10 %',
    bBinsIncluded: 'Botes incluidos en VIP',
    bPlan: 'Membresía anual',
    plansTitle: 'Elige tu plan',
    plansLead: 'Los mismos beneficios en los dos. Cancela cuando quieras desde la app.',
    monthly: 'Mensual',
    yearly: 'Anual',
    monthlyLine: 'Para probar sin compromiso.',
    yearlyLine: (p: string) => `Equivale a ${p} al mes.`,
    perMonthLong: 'al mes',
    perYear: 'al año',
    best: '2 meses gratis',
    chooseMonthly: 'Empezar mensual',
    chooseYearly: 'Empezar anual',
    stepsTitle: 'Cómo funciona',
    steps: [
      ['Únete en la app', 'Elige mensual o anual en la sección VIP de tu cuenta.'],
      ['Reserva como siempre', 'Los días llenos te muestran horarios y tu cita entra primero.'],
      ['Paga menos', 'El 10 % aparece solo en el resumen antes de confirmar.'],
    ] as [string, string][],
    compareTitle: 'Con y sin membresía',
    compareCaption: 'Comparación entre reservar sin membresía y con Black Seat VIP',
    feature: 'Ventaja',
    noMember: 'Sin membresía',
    vip: 'VIP',
    compare: [
      ['Días con la agenda llena', 'Eliges otro día', 'Tu cita entra primero'],
      ['Precio de los servicios', 'Precio normal', '10 % menos en todo'],
      ['Botes de basura', '$35 por visita', '1 limpieza al mes incluida'],
      ['Cambiar la cita', 'Hasta 24 h antes', 'Hasta 2 h antes'],
      ['Costo', 'Sin costo', 'Desde $24 al mes'],
    ] as [string, string, string][],
    faqTitle: 'Preguntas sobre VIP',
    faqs: [
      ['¿Cuándo empiezan los beneficios?', 'En cuanto te unes. Tu próxima reserva ya tiene el descuento y la prioridad.'],
      ['¿Puedo cancelar?', 'Sí, desde la app y sin llamadas. Mantienes los beneficios hasta el final del periodo que pagaste.'],
      ['¿La prioridad garantiza una cita?', 'Entras primero si hay un profesional disponible ese día. Si no lo hay, te ofrecemos el primer horario libre.'],
      ['¿La limpieza de botes se acumula?', 'No. Es una visita al mes; si no la usas, no pasa al mes siguiente.'],
      ['¿El 10 % se suma a otras promociones?', 'No se combina: siempre se aplica el descuento más alto.'],
    ] as [string, string][],
    closeTitle: 'Hazte VIP hoy y reserva primero mañana',
  },
  en: {
    eyebrow: 'Black Seat VIP · North Carolina',
    title: 'First in line.',
    lead: 'A membership for people who use Black Seat often: your booking goes first when the day is full, you pay 10% less on everything and your trash bins get cleaned every month.',
    from: (p: string) => `From ${p} a month on the yearly plan.`,
    join: 'Go VIP',
    calc: 'Calculate my savings',
    cardMember: 'Member',
    cardCity: 'Charlotte · Raleigh',
    perMonth: '/ mo',
    benefitsTitle: 'What changes as a VIP',
    benefitsLead: 'Four perks that apply on their own: no coupons, no codes.',
    benefitMore: {
      priority: 'When a day is fully booked, VIP members still see open times. If a pro is free, your booking goes ahead of the rest.',
      discount: 'The discount shows up by itself in the payment summary, for Detailing, Towing and Personal Washing, long distance included.',
      bins: 'One pressure cleaning of up to 3 bins every month, the day after pickup. No $35 per visit.',
      reschedule: 'Move your booking for free up to 2 hours before. Without membership, the limit is 24 hours.',
    } as Record<string, string>,
    calcTitle: 'Is it worth it?',
    calcLead: 'Tell us how much you use Black Seat in a year and compare. We use the yearly plan and reference prices.',
    calcInputs: 'Your use in a year',
    rowDetailing: 'Detailing Premium',
    rowTowing: 'Auction pickups',
    rowWashing: 'Driveway and sidewalks',
    each: (p: string) => `${p} each`,
    less: (l: string) => `One less: ${l}`,
    more: (l: string) => `One more: ${l}`,
    binsLabel: 'Monthly trash bin cleaning',
    binsHint: (p: string) => `${p} per visit if paid separately`,
    without: 'Without VIP',
    with: 'With VIP',
    withNote: 'Includes the yearly membership',
    save: 'You save per year',
    noSave: 'With this use it does not pay off yet',
    noSaveHint: (p: string) => `The monthly bin cleaning pays for the plan on its own. With the 10% alone, it pays off from ${p} a year in services.`,
    breakdown: 'How we calculate it',
    bServices: 'Services at regular price',
    bBins: 'Bins, 12 visits',
    bDiscount: '10% VIP discount',
    bBinsIncluded: 'Bins included in VIP',
    bPlan: 'Yearly membership',
    plansTitle: 'Pick your plan',
    plansLead: 'Same perks on both. Cancel anytime from the app.',
    monthly: 'Monthly',
    yearly: 'Yearly',
    monthlyLine: 'Try it with no commitment.',
    yearlyLine: (p: string) => `Works out to ${p} a month.`,
    perMonthLong: 'per month',
    perYear: 'per year',
    best: '2 months free',
    chooseMonthly: 'Start monthly',
    chooseYearly: 'Start yearly',
    stepsTitle: 'How it works',
    steps: [
      ['Join in the app', 'Pick monthly or yearly in the VIP section of your account.'],
      ['Book as usual', 'Full days still show you times and your booking goes first.'],
      ['Pay less', 'The 10% shows up by itself in the summary before you confirm.'],
    ] as [string, string][],
    compareTitle: 'With and without membership',
    compareCaption: 'Comparison between booking without membership and with Black Seat VIP',
    feature: 'Perk',
    noMember: 'No membership',
    vip: 'VIP',
    compare: [
      ['Fully booked days', 'You pick another day', 'Your booking goes first'],
      ['Service prices', 'Regular price', '10% off everything'],
      ['Trash bins', '$35 per visit', '1 cleaning a month included'],
      ['Changing your booking', 'Up to 24 h before', 'Up to 2 h before'],
      ['Cost', 'Free', 'From $24 a month'],
    ] as [string, string, string][],
    faqTitle: 'VIP questions',
    faqs: [
      ['When do the perks start?', 'As soon as you join. Your next booking already gets the discount and priority.'],
      ['Can I cancel?', 'Yes, from the app, no calls. You keep the perks until the end of the period you paid for.'],
      ['Does priority guarantee a booking?', 'You go first if a pro is available that day. If not, we offer you the first open time.'],
      ['Do bin cleanings roll over?', 'No. It is one visit a month; if you skip it, it does not carry to the next month.'],
      ['Does the 10% stack with other promos?', 'It does not stack: the highest discount always applies.'],
    ] as [string, string][],
    closeTitle: 'Go VIP today and book first tomorrow',
  },
};

/* ─────────────── Hero ─────────────── */

/** The membership as an object (Superpower reference): a dark card with the B mark, road stripes and the price. */
function MemberCard() {
  const t = useT(messages);
  const locale = useLocale();
  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: 440,
        aspectRatio: '1.586',
        mx: { xs: 0, md: 'auto' },
        borderRadius: '20px',
        overflow: 'hidden',
        p: { xs: 5, md: 6 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: bs.surface.raised,
        backgroundImage: `radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, ${bs.brand.primary} 34%, transparent) 0%, transparent 60%), repeating-linear-gradient(118deg, color-mix(in srgb, ${bs.text.primary} 5%, transparent) 0 10px, transparent 10px 26px)`,
        border: `1px solid ${bs.border.subtle}`,
        boxShadow: bs.elevation.e3,
        transform: { md: 'rotate(-5deg)' },
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <BlackSeatMark size={44} />
        <Typography component="span" sx={poster('2.75rem', '3.25rem')}>
          VIP
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 3 }}>
        <Box>
          <Typography component="span" sx={{ display: 'block', fontSize: '0.75rem', color: bs.text.secondary, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
            {t.cardMember}
          </Typography>
          <Typography component="span" sx={{ display: 'block', fontWeight: 700, mt: 0.5 }}>
            {t.cardCity}
          </Typography>
        </Box>
        <Typography component="span" sx={{ fontWeight: 800, fontSize: '1.5rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {formatMoney(vipPlans.monthly, locale).replace(/\.00$/, '')}
          <Box component="span" sx={{ fontSize: '0.875rem', fontWeight: 600, color: bs.text.secondary, ml: 1 }}>
            {t.perMonth}
          </Box>
        </Typography>
      </Box>
    </Box>
  );
}

function Hero() {
  const t = useT(messages);
  const locale = useLocale();
  return (
    <SchemeScope scheme="dark">
      <Box component="section" aria-labelledby="h-hero" sx={{ backgroundColor: bs.surface.canvas, color: bs.text.primary, overflow: 'hidden' }}>
        <Box
          sx={{
            maxWidth: layout.maxWidth.wide,
            mx: 'auto',
            px: gutters,
            pt: { xs: 10, md: 16 },
            pb: { xs: 12, md: 18 },
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,7fr) minmax(0,5fr)' },
            gap: { xs: 12, md: 10 },
            alignItems: 'center',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Eyebrow>{t.eyebrow}</Eyebrow>
            <Typography id="h-hero" component="h1" sx={poster('clamp(4rem, 19vw, 6rem)', 'clamp(7rem, 10vw, 9.5rem)')}>
              {t.title}
            </Typography>
            <Typography sx={{ fontSize: { xs: '1.0625rem', md: '1.1875rem' }, lineHeight: 1.55, color: bs.text.secondary, maxWidth: 520 }}>{t.lead}</Typography>
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button href={JOIN} endIcon={<ArrowForwardRounded />}>
                {t.join}
              </Button>
              <Button variant="secondary" href="#ahorro">
                {t.calc}
              </Button>
            </Box>
            <Typography variant="body2" sx={{ color: bs.text.secondary }}>
              {t.from(formatMoney(yearlyPerMonth, locale).replace(/\.00$/, ''))}
            </Typography>
          </Box>
          <MemberCard />
        </Box>
        <Stripes />
      </Box>
    </SchemeScope>
  );
}

/* ─────────────── Beneficios ─────────────── */

function Benefits() {
  const t = useT(messages);
  const locale = useLocale();
  return (
    <Band id="beneficios" aria-labelledby="h-benefits">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,7fr) minmax(0,5fr)' }, gap: { xs: 3, md: 12 }, alignItems: 'end', mb: { xs: 8, md: 12 } }}>
        <PosterTitle id="h-benefits">{t.benefitsTitle}</PosterTitle>
        <Typography sx={{ color: bs.text.secondary, maxWidth: 420 }}>{t.benefitsLead}</Typography>
      </Box>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))' }, columnGap: { sm: 8, md: 12 }, borderTop: `2px solid ${bs.text.primary}` }}>
        {vipBenefits.map((b, i) => {
          const Icon = icons[b.icon];
          return (
            <Box component="li" key={b.icon} sx={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: { xs: 4, md: 6 }, py: { xs: 6, md: 8 }, borderBottom: `1px solid ${bs.border.subtle}` }}>
              <Typography component="span" aria-hidden sx={{ ...poster('2.5rem', '3.5rem'), color: bs.text.secondary, minWidth: { xs: 44, md: 64 } }}>
                {String(i + 1).padStart(2, '0')}
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Icon aria-hidden sx={{ fontSize: 28, color: bs.text.primary }} />
                <Typography variant="h3" component="h3">
                  {b.title[locale]}
                </Typography>
                <Typography sx={{ color: bs.text.secondary, lineHeight: 1.55 }}>{t.benefitMore[b.icon]}</Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Band>
  );
}

/* ─────────────── Calculadora ─────────────── */

function Stepper({ label, hint, value, onChange, max = 12 }: { label: string; hint: string; value: number; onChange: (v: number) => void; max?: number }) {
  const t = useT(messages);
  const id = useId();
  return (
    <Box role="group" aria-labelledby={`${id}-l`} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, py: 4, borderBottom: `1px solid ${bs.border.subtle}` }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography id={`${id}-l`} sx={{ fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ color: bs.text.secondary }}>
          {hint}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
        <IconButton label={t.less(label)} icon={<RemoveRounded />} variant="outlined" size="md" disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))} />
        <Box component="output" aria-live="polite" sx={{ minWidth: 32, textAlign: 'center', fontWeight: 800, fontSize: '1.25rem', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Box>
        <IconButton label={t.more(label)} icon={<AddRounded />} variant="outlined" size="md" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} />
      </Box>
    </Box>
  );
}

function Savings() {
  const t = useT(messages);
  const locale = useLocale();
  const money = (n: number) => formatMoney(Math.round(n), locale).replace(/\.00$/, '');
  const [det, setDet] = useState(2);
  const [tow, setTow] = useState(1);
  const [wash, setWash] = useState(0);
  const [withBins, setWithBins] = useState(true);

  const services = det * typical.detailing.price + tow * typical.towing.price + wash * typical.washing.price;
  const binsYear = withBins ? bins.price * 12 : 0;
  const without = services + binsYear;
  const discount = Math.round(services * DISCOUNT * 100) / 100;
  const withVip = services - discount + vipPlans.yearly;
  const saving = without - withVip;
  const max = Math.max(without, withVip, 1);

  const bar = (label: string, amount: number, strong: boolean, note?: string) => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 3, mb: 1.5 }}>
        <Typography sx={{ fontWeight: 600 }}>
          {label}
          {note && (
            <Box component="span" sx={{ display: 'block', fontWeight: 400, fontSize: '0.8125rem', color: bs.text.secondary }}>
              {note}
            </Box>
          )}
        </Typography>
        <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{money(amount)}</Typography>
      </Box>
      <Box aria-hidden sx={{ height: 10, borderRadius: `${radius.pill}px`, backgroundColor: bs.surface.muted, overflow: 'hidden' }}>
        <Box sx={{ height: '100%', width: `${(amount / max) * 100}%`, borderRadius: 'inherit', backgroundColor: strong ? bs.brand.primary : bs.text.secondary, transition: 'width 240ms cubic-bezier(.2,.8,.2,1)', '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }} />
      </Box>
    </Box>
  );

  const line = (label: string, amount: number, sign: '' | '−' | '+') => (
    <Box component="li" sx={{ display: 'flex', justifyContent: 'space-between', gap: 3, py: 1.5, fontSize: '0.875rem' }}>
      <span>{label}</span>
      <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {sign && `${sign} `}
        {money(amount)}
      </Box>
    </Box>
  );

  return (
    <Band id="ahorro" aria-labelledby="h-savings">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,7fr) minmax(0,5fr)' }, gap: { xs: 3, md: 12 }, alignItems: 'end', mb: { xs: 8, md: 12 } }}>
        <PosterTitle id="h-savings">{t.calcTitle}</PosterTitle>
        <Typography sx={{ color: bs.text.secondary, maxWidth: 420 }}>{t.calcLead}</Typography>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,7fr) minmax(0,5fr)' }, gap: { xs: 5, md: 6 }, alignItems: 'stretch' }}>
        <Box sx={{ p: { xs: 5, md: 8 }, borderRadius: `${radius.lg}px`, border: `1px solid ${bs.border.subtle}`, backgroundColor: bs.surface.raised, overflow: 'hidden' }}>
          <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
            {t.calcInputs}
          </Typography>
          <Stepper label={t.rowDetailing} hint={t.each(money(typical.detailing.price))} value={det} onChange={setDet} />
          <Stepper label={t.rowTowing} hint={t.each(money(typical.towing.price))} value={tow} onChange={setTow} />
          <Stepper label={t.rowWashing} hint={t.each(money(typical.washing.price))} value={wash} onChange={setWash} />
          <Box sx={{ pt: 4 }}>
            <Switch label={t.binsLabel} description={t.binsHint(money(bins.price))} checked={withBins} onChange={setWithBins} />
          </Box>
        </Box>
        <SchemeScope scheme="dark">
          <Box sx={{ height: '100%', p: { xs: 5, md: 8 }, borderRadius: `${radius.lg}px`, backgroundColor: bs.surface.canvas, color: bs.text.primary, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Box aria-live="polite" aria-atomic="true">
              <Eyebrow>{saving > 0 ? t.save : t.noSave}</Eyebrow>
              {saving > 0 ? (
                <Typography component="p" sx={{ ...poster('4.5rem', '5.5rem'), mt: 2, fontVariantNumeric: 'tabular-nums', color: bs.brand.primary }}>
                  {money(Math.round(saving))}
                </Typography>
              ) : (
                <Typography sx={{ mt: 2, color: bs.text.secondary }}>{t.noSaveHint(money(vipPlans.yearly / DISCOUNT))}</Typography>
              )}
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {bar(t.without, without, false)}
              {bar(t.with, withVip, true, t.withNote)}
            </Box>
            <Box component="details" sx={{ mt: 'auto', borderTop: `1px solid ${bs.border.subtle}`, pt: 3, '& summary': { cursor: 'pointer', fontWeight: 600, minHeight: 44, display: 'flex', alignItems: 'center', '&:focus-visible': { outline: `2px solid ${bs.focus.ring}`, outlineOffset: 2, borderRadius: '4px' } } }}>
              <summary>{t.breakdown}</summary>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, color: bs.text.secondary }}>
                {line(t.bServices, services, '')}
                {withBins && line(t.bBins, binsYear, '+')}
                {line(t.bDiscount, discount, '−')}
                {withBins && line(t.bBinsIncluded, binsYear, '−')}
                {line(t.bPlan, vipPlans.yearly, '+')}
              </Box>
            </Box>
          </Box>
        </SchemeScope>
      </Box>
    </Band>
  );
}

/* ─────────────── Planes ─────────────── */

function Plans() {
  const t = useT(messages);
  const locale = useLocale();
  const card = (kind: 'monthly' | 'yearly') => {
    const yearly = kind === 'yearly';
    return (
      <Box
        component="li"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          p: { xs: 5, md: 7 },
          borderRadius: `${radius.lg}px`,
          border: `${yearly ? 2 : 1}px solid ${yearly ? bs.brand.primary : bs.border.subtle}`,
          backgroundColor: bs.surface.raised,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 3, minHeight: 28 }}>
          <Typography variant="h3" component="h3">
            {yearly ? t.yearly : t.monthly}
          </Typography>
          {yearly && <Tag tone="brand" size="sm" label={t.best} />}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
          <Price amount={yearly ? vipPlans.yearly : vipPlans.monthly} size="xl" />
          <Typography sx={{ color: bs.text.secondary }}>{yearly ? t.perYear : t.perMonthLong}</Typography>
        </Box>
        <Typography sx={{ color: bs.text.secondary, mt: -2 }}>{yearly ? t.yearlyLine(formatMoney(yearlyPerMonth, locale).replace(/\.00$/, '')) : t.monthlyLine}</Typography>
        <Box sx={{ mt: 'auto' }}>
          <Button fullWidth variant={yearly ? 'primary' : 'secondary'} href={JOIN}>
            {yearly ? t.chooseYearly : t.chooseMonthly}
          </Button>
        </Box>
      </Box>
    );
  };
  return (
    <Band dark id="planes" aria-labelledby="h-plans">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,5fr) minmax(0,7fr)' }, gap: { xs: 8, md: 12 }, alignItems: 'start' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <PosterTitle id="h-plans">{t.plansTitle}</PosterTitle>
          <Typography sx={{ color: bs.text.secondary, maxWidth: 380 }}>{t.plansLead}</Typography>
        </Box>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))' }, gap: { xs: 4, md: 5 } }}>
          {card('monthly')}
          {card('yearly')}
        </Box>
      </Box>
      <Box sx={{ mt: { xs: 12, md: 18 } }}>
        <Typography variant="h3" component="h3" sx={{ mb: 5 }}>
          {t.stepsTitle}
        </Typography>
        <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(3, minmax(0,1fr))' }, gap: { xs: 0, md: 8 }, borderTop: `1px solid ${bs.border.subtle}` }}>
          {t.steps.map(([title, body], i) => (
            <Box component="li" key={title} sx={{ display: 'flex', gap: 4, py: 5, borderBottom: { xs: `1px solid ${bs.border.subtle}`, md: 'none' } }}>
              <Typography component="span" aria-hidden sx={{ ...poster('2rem', '2.25rem'), color: bs.brand.primary }}>
                {i + 1}
              </Typography>
              <Box>
                <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
                <Typography variant="body2" sx={{ color: bs.text.secondary, mt: 1 }}>
                  {body}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Band>
  );
}

/* ─────────────── Comparación ─────────────── */

function Compare() {
  const t = useT(messages);
  const cell = { py: { xs: 3.5, md: 4.5 }, px: { xs: 2, md: 4 }, textAlign: 'left' as const, verticalAlign: 'top', borderBottom: `1px solid ${bs.border.subtle}`, fontSize: { xs: '0.875rem', md: '1rem' } };
  const vipCol = { backgroundColor: bs.surface.muted, fontWeight: 650 };
  return (
    <Band id="comparar" aria-labelledby="h-compare">
      <PosterTitle id="h-compare" sx={{ mb: { xs: 8, md: 12 }, maxWidth: 760 }}>
        {t.compareTitle}
      </PosterTitle>
      <Box component="table" sx={{ position: 'relative', width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <Box component="caption" sx={{ position: 'absolute', width: '1px', height: '1px', m: '-1px', p: 0, border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
          {t.compareCaption}
        </Box>
        <colgroup>
          <col style={{ width: '36%' }} />
          <col style={{ width: '32%' }} />
          <col style={{ width: '32%' }} />
        </colgroup>
        <thead>
          <Box component="tr" sx={{ borderBottom: `2px solid ${bs.text.primary}` }}>
            <Box component="th" scope="col" sx={{ ...cell, color: bs.text.secondary, fontWeight: 600 }}>
              {t.feature}
            </Box>
            <Box component="th" scope="col" sx={{ ...cell, color: bs.text.secondary, fontWeight: 600 }}>
              {t.noMember}
            </Box>
            <Box component="th" scope="col" sx={{ ...cell, ...vipCol, borderTopLeftRadius: `${radius.md}px`, borderTopRightRadius: `${radius.md}px` }}>
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                <BlackSeatMark size={22} />
                {t.vip}
              </Box>
            </Box>
          </Box>
        </thead>
        <tbody>
          {t.compare.map(([feature, no, yes]) => (
            <tr key={feature}>
              <Box component="th" scope="row" sx={{ ...cell, fontWeight: 600 }}>
                {feature}
              </Box>
              <Box component="td" sx={{ ...cell, color: bs.text.secondary }}>
                {no}
              </Box>
              <Box component="td" sx={{ ...cell, ...vipCol }}>
                {yes}
              </Box>
            </tr>
          ))}
        </tbody>
      </Box>
      <Box sx={{ mt: { xs: 8, md: 10 }, display: 'flex', justifyContent: { md: 'flex-end' } }}>
        <Button href={JOIN} endIcon={<ArrowForwardRounded />}>
          {t.join}
        </Button>
      </Box>
    </Band>
  );
}

/* ─────────────── Página ─────────────── */

function VipContent() {
  const t = useT(messages);
  return (
    <>
      <Box component="main" id="main">
        <Hero />
        <Benefits />
        <Savings />
        <Plans />
        <Compare />
        <Faq title={t.faqTitle} items={t.faqs} />
      </Box>
      <SiteFooter title={t.closeTitle} cta={t.join} ctaHref={JOIN} />
    </>
  );
}

export function VipPage() {
  return (
    <SiteShell page="vip">
      <VipContent />
    </SiteShell>
  );
}
