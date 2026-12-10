import Box from '@mui/material/Box';
import Portal from '@mui/material/Portal';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { radius } from '../../../theme/tokens';
import { Button } from '../../actions/Button/Button';

export interface TourStep {
  /** `data-tour` value of the element to highlight. A step whose element is not on screen is skipped. */
  target: string;
  title: string;
  body: string;
}

export interface GuidedTourProps {
  /** Shown once per device: remembered in localStorage under `bs-tour-<id>`. */
  id: string;
  steps: TourStep[];
  /** Wait (e.g. until a permission sheet closes) before starting. */
  enabled?: boolean;
  /** Ignore the "already seen" memory (Storybook). */
  force?: boolean;
}

const messages = {
  es: { next: 'Siguiente', done: 'Entendido', skip: 'Saltar', of: (n: number, total: number) => `${n} de ${total}` },
  en: { next: 'Next', done: 'Got it', skip: 'Skip', of: (n: number, total: number) => `${n} of ${total}` },
};

const seenKey = (id: string) => `bs-tour-${id}`;
const wasSeen = (id: string) => {
  try {
    return localStorage.getItem(seenKey(id)) === '1';
  } catch {
    return false;
  }
};
const PAD = 8;
const find = (target: string) => document.querySelector<HTMLElement>(`[data-tour="${target}"]`);

/**
 * First-time guide: dims the screen, cuts a spotlight around one element at a time and explains it in a bubble
 * with "Siguiente" / "Saltar". Runs once per device and per `id`.
 * ponytail: positions from getBoundingClientRect on scroll/resize; no arrow, no animation between steps.
 */
export function GuidedTour({ id, steps, enabled = true, force = false }: GuidedTourProps) {
  const t = useT(messages);
  const [open, setOpen] = useState(() => force || !wasSeen(id));
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const primary = useRef<HTMLButtonElement>(null);

  // Only the steps whose element exists right now (e.g. no "próxima cita" card for a new customer).
  const [live, setLive] = useState<TourStep[]>([]);
  const targets = steps.map((s) => s.target).join('|');
  useEffect(() => {
    if (!open || !enabled) return;
    // Let the screen finish its entry transition and lazy content (map) mount first.
    const timer = setTimeout(() => setLive(steps.filter((s) => find(s.target))), 600);
    return () => clearTimeout(timer);
    // `targets` stands for `steps`: callers may pass a fresh array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, enabled, targets]);

  const step = live[index];
  const finish = useCallback(() => {
    try {
      localStorage.setItem(seenKey(id), '1');
    } catch {
      /* private mode: shows again next time */
    }
    setOpen(false);
  }, [id]);

  useLayoutEffect(() => {
    if (!step) return;
    const el = find(step.target);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'auto' });
    const measure = () => setRect(el.getBoundingClientRect());
    measure();
    addEventListener('resize', measure);
    addEventListener('scroll', measure, true);
    return () => {
      removeEventListener('resize', measure);
      removeEventListener('scroll', measure, true);
    };
  }, [step]);

  useEffect(() => {
    if (rect) primary.current?.focus();
  }, [rect, index]);

  if (!open || !enabled || !step || !rect) return null;

  const last = index === live.length - 1;
  const below = rect.top + rect.height / 2 < innerHeight / 2;
  const hole = { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 };

  return (
    <Portal>
      <Box sx={{ position: 'fixed', inset: 0, zIndex: 1500 }}>
        {/* The scrim is the spotlight's shadow; it also swallows taps on the screen behind. */}
        <Box
          aria-hidden
          sx={{ position: 'fixed', ...hole, borderRadius: `${radius.lg}px`, boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.62)', outline: `2px solid ${bs.brand.primary}`, pointerEvents: 'none' }}
        />
        <Box
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
          sx={{
            position: 'fixed',
            left: 16,
            right: 16,
            mx: 'auto',
            maxWidth: 420,
            ...(below ? { top: Math.min(hole.top + hole.height + 12, innerHeight - 220) } : { bottom: Math.min(innerHeight - hole.top + 12, innerHeight - 220) }),
            p: 5,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
            borderRadius: `${radius.lg}px`,
            backgroundColor: bs.surface.raised,
            color: bs.text.primary,
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.28)',
          }}
        >
          <Typography variant="caption" sx={{ color: bs.text.secondary, fontVariantNumeric: 'tabular-nums' }}>
            {t.of(index + 1, live.length)}
          </Typography>
          <Typography id="tour-title" variant="h3" component="h2">
            {step.title}
          </Typography>
          <Typography id="tour-body" variant="body2" sx={{ color: bs.text.secondary }}>
            {step.body}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 3, mt: 1 }}>
            {!last ? (
              <Button variant="quiet" size="sm" onClick={finish}>
                {t.skip}
              </Button>
            ) : (
              <span />
            )}
            <Button ref={primary} size="sm" onClick={() => (last ? finish() : (setRect(null), setIndex((i) => i + 1)))}>
              {last ? t.done : t.next}
            </Button>
          </Box>
        </Box>
      </Box>
    </Portal>
  );
}
