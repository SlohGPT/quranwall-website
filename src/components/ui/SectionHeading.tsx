import type { ReactNode } from 'react';
import Reveal from './Reveal';
import Line from './Lines';
import { useRtl } from '../copyVars';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  /** Muted second line of the headline (text-white/40). */
  muted?: ReactNode;
  /** Optional supporting paragraph under the headline. */
  children?: ReactNode;
  /** 'start': centred on phones and tablets like the other sections, at the reading edge in the two-column layout (lg). */
  align?: 'left' | 'center' | 'start';
  id?: string;
  className?: string;
}

// One heading for every homepage section: gold tracked eyebrow with a short rule, bold DM Sans headline,
// muted second line. Keeps the rhythm identical from section to section.
export default function SectionHeading({
  eyebrow,
  title,
  muted,
  children,
  align = 'left',
  id,
  className = '',
}: SectionHeadingProps) {
  const center = align === 'center';
  const start = align === 'start';
  const rtl = useRtl();
  return (
    <Reveal variant="lines" className={`${center ? 'text-center mx-auto' : start ? `text-center ${rtl ? 'lg:text-right' : 'lg:text-left'}` : rtl ? 'text-right' : 'text-left'} ${className}`}>
      <p
        className={`m-fade mb-5 flex items-center gap-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.2em] text-brand ${
          center ? 'justify-center' : start ? 'justify-center lg:justify-start' : ''
        }`}
      >
        <span aria-hidden="true" className={`h-px w-8 ${rtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'} from-transparent to-brand/60`} />
        {eyebrow}
        {(center || start) && <span aria-hidden="true" className={`h-px w-8 ${start ? 'lg:hidden' : ''} ${rtl ? 'bg-gradient-to-r' : 'bg-gradient-to-l'} from-transparent to-brand/60`} />}
      </p>
      <h2 id={id} className="text-[2rem] min-[400px]:text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
        <Line>{title}</Line>
        {muted && (
          <>
            {' '}
            <Line n={1} className="text-white/40">{muted}</Line>
          </>
        )}
      </h2>
      {children && (
        <p className={`m-fade mt-5 text-base sm:text-lg leading-relaxed text-white/60 ${center ? 'mx-auto max-w-2xl' : 'max-w-xl'}`}>
          {children}
        </p>
      )}
    </Reveal>
  );
}
