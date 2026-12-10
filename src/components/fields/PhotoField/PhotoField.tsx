import CameraAltOutlined from '@mui/icons-material/CameraAltOutlined';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import { useId, useRef, useState, type ChangeEvent } from 'react';
import { compressPhoto } from '../../../app/vehiclePhoto';
import { useT } from '../../../i18n/locale';
import { visuallyHidden } from '../../../theme/a11y';
import { bs } from '../../../theme/theme';
import { radius, transition } from '../../../theme/tokens';
import { Button } from '../../actions/Button/Button';
import { Media } from '../../layout/Media/Media';

export interface PhotoFieldProps {
  /** Visible label above the field (also its accessible name). */
  label: string;
  /** JPEG data URL of the photo, or `''` while there is none. */
  value: string;
  /** Called with the compressed JPEG data URL (longest side ≤ 1280 px). */
  onChange: (dataUrl: string) => void;
  /** Hint under the label: what to photograph. */
  hint?: string;
  /** Validation message from the form (nothing taken yet). */
  error?: string;
  /** Describes the photo for screen readers. */
  alt?: string;
}

const messages = {
  es: { take: 'Tomar foto', retake: 'Tomar otra', processing: 'Preparando la foto…', failed: 'No pudimos leer esa foto. Inténtalo de nuevo.', alt: 'Foto de tu vehículo' },
  en: { take: 'Take photo', retake: 'Take another', processing: 'Preparing the photo…', failed: "We couldn't read that photo. Try again.", alt: 'Photo of your vehicle' },
};

/**
 * One photo from the camera. A native `<input type="file" accept="image/*" capture="environment">`: the phone
 * opens its camera (the Android WebView does it through its file chooser) and the browser on desktop opens a file picker.
 * The picture is compressed here (JPEG, ≤ 1280 px) before it reaches the form.
 */
export function PhotoField({ label, value, onChange, hint, error, alt }: PhotoFieldProps) {
  const t = useT(messages);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = failed ? t.failed : error;

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same photo can be chosen again
    if (!file) return;
    setBusy(true);
    setFailed(false);
    try {
      onChange(await compressPhoto(file));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const open = () => input.current?.click();

  return (
    <Box role="group" aria-labelledby={`${id}-label`} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Typography id={`${id}-label`} variant="label" component="p">
          {label}
        </Typography>
        {hint && (
          <Typography variant="body2" sx={{ color: bs.text.secondary }}>
            {hint}
          </Typography>
        )}
      </Box>
      <input ref={input} type="file" accept="image/*" capture="environment" onChange={pick} tabIndex={-1} aria-hidden style={{ display: 'none' }} />
      {value ? (
        <>
          <Media src={value} alt={alt ?? t.alt} ratio="4:3" radius="lg" />
          <Box>
            <Button variant="secondary" size="md" startIcon={<CameraAltOutlined />} loading={busy} onClick={open}>
              {t.retake}
            </Button>
          </Box>
        </>
      ) : (
        <ButtonBase
          onClick={open}
          disabled={busy}
          aria-describedby={message ? `${id}-msg` : undefined}
          sx={{
            minHeight: 148,
            width: '100%',
            flexDirection: 'column',
            gap: 2,
            borderRadius: `${radius.lg}px`,
            border: `1.5px dashed ${message ? bs.status.danger.solid : bs.border.strong}`,
            backgroundColor: bs.surface.subtle,
            color: bs.text.primary,
            font: 'inherit',
            transition: transition('background-color', 'border-color'),
            '@media (hover: hover)': { '&:hover': { backgroundColor: bs.action.hover } },
            '&.Mui-focusVisible': { outline: `2px solid ${bs.focus.ring}`, outlineOffset: '2px' },
          }}
        >
          <CameraAltOutlined aria-hidden sx={{ fontSize: 32 }} />
          <Typography variant="label" component="span">
            {busy ? t.processing : t.take}
          </Typography>
        </ButtonBase>
      )}
      {message && (
        <Typography id={`${id}-msg`} variant="caption" role="alert" sx={{ display: 'inline-flex', alignItems: 'flex-start', gap: 1, color: bs.status.danger.fg }}>
          <ErrorOutlineRounded aria-hidden sx={{ fontSize: 16, mt: '1px' }} />
          {message}
        </Typography>
      )}
      <Box component="span" role="status" aria-live="polite" sx={visuallyHidden}>
        {busy ? t.processing : ''}
      </Box>
    </Box>
  );
}
