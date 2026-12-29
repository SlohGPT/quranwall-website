import { splitAt } from '../i18n/format';
import { useDownloads, useRtl } from './copyVars';

/**
 * A sentence with the number of believers in it ("{downloads} believers"): the number and its plus in white and strong,
 * the words as they come. On a right-to-left page the number keeps its own direction, so the plus stays behind it.
 */
export default function BelieversText({ text }: { text: string }) {
  const number = useDownloads();
  const rtl = useRtl();
  const [before, after] = splitAt(text, 'downloads');
  return (
    <>
      {before}
      {rtl ? <bdi dir="ltr" className="font-semibold text-white">{number}</bdi> : <span className="font-semibold text-white">{number}</span>}
      {after}
    </>
  );
}
