import PhoneFrame from '../mockup/PhoneFrame';
import { LockScreenReal, photoSrc, type Show } from '../app/LockWall';
import type { DemoAyah } from '../app/data';
import { useToday } from '../../lib/today';

export type PhotoId = Parameters<typeof photoSrc>[0];

/**
 * A framed iPhone whose Lock Screen carries one whole ayah on one of the app's photographs, drawn as the app sets it.
 * `size` is the app's text size in points of a 402 wide screen (26.9 = 100 %, the app goes to 180 %). Fills its parent.
 */
export default function PhotoPhone({ photo, src, ayah, size = 34, show }: { photo?: PhotoId; src?: string; ayah: DemoAyah; size?: number; show?: Show }) {
  const date = useToday();
  return (
    <PhoneFrame>
      <LockScreenReal src={src ?? photoSrc(photo ?? '15')} ayah={ayah} date={date} size={size} show={show} />
    </PhoneFrame>
  );
}
