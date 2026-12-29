import type { CSSProperties, ReactNode } from 'react';
import { Island, Points } from './ios';

type Props = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const metal = 'linear-gradient(145deg,#6b6b71 0%,#3a3a3f 22%,#1d1d21 50%,#2c2c31 78%,#55555b 100%)';
const buttonMetal = 'linear-gradient(90deg,#1e1f24,#5b5e68 45%,#2a2b31)';

/**
 * An iPhone 17 Pro drawn in CSS: screen 402 x 874 points, a black edge of 2.4 % and a metal rim of 1.6 % of the screen's width.
 * The frame is its own size container: set its width from
 * the parent (w-[260px], w-full ...) and everything inside scales (container query units).
 */
export default function PhoneFrame({ children, className = '', style }: Props) {
  return (
    <div
      className={`relative w-full ${className}`}
      style={{ containerType: 'inline-size', aspectRatio: '1 / 2.087', ...style }}
    >
      {/* side buttons (behind the frame so only the outer edge shows) */}
      <span aria-hidden="true" className="absolute" style={{ left: '-0.75cqw', top: '14%', width: '1.2cqw', height: '3.4%', borderRadius: '0.5cqw', background: buttonMetal }} />
      <span aria-hidden="true" className="absolute" style={{ left: '-0.75cqw', top: '20.5%', width: '1.2cqw', height: '6.4%', borderRadius: '0.5cqw', background: buttonMetal }} />
      <span aria-hidden="true" className="absolute" style={{ left: '-0.75cqw', top: '28.5%', width: '1.2cqw', height: '6.4%', borderRadius: '0.5cqw', background: buttonMetal }} />
      <span aria-hidden="true" className="absolute" style={{ right: '-0.75cqw', top: '25%', width: '1.2cqw', height: '10%', borderRadius: '0.5cqw', background: buttonMetal, transform: 'scaleX(-1)' }} />

      {/* titanium band */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: '18.33cqw',
          background: metal,
          boxShadow: [
            'inset 0 0 0 0.22cqw rgba(255,255,255,0.62)',
            '0 0 0 0.1cqw rgba(0,0,0,0.5)',
            '0 3cqw 6cqw -1cqw rgba(0,0,0,0.45)',
            '0 14cqw 28cqw -4cqw rgba(0,0,0,0.6)',
          ].join(','),
        }}
      >
        {/* black bezel */}
        <div
          className="absolute"
          style={{ inset: '1.48cqw', borderRadius: '16.85cqw', background: '#050507' }}
        >
          {/* screen */}
          {/* clip-path + isolation: WebKit ignores overflow + radius for children on their own compositing layer (transform, animation, filter) */}
          <div className="absolute overflow-hidden" style={{ inset: '2.22cqw', borderRadius: '14.63cqw', background: '#05040f', clipPath: 'inset(0 round 14.63cqw)', isolation: 'isolate' }}>
            {children}
            <Points className="z-30 pointer-events-none"><Island /></Points>
            {/* glass reflection */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30"
              style={{ background: 'linear-gradient(115deg,rgba(255,255,255,0.09) 0%,rgba(255,255,255,0) 32%)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
