import { BAR_SQUARES, type TimeBar as Bar } from '../engine/timeBar';

interface Props {
  bar: Bar | null;
  /** Upcoming songs: outlined, empty squares. */
  pending?: boolean;
  label?: string;
}

export function TimeBar({ bar, pending, label }: Props) {
  return (
    <span className={pending ? 'time-bar pending' : 'time-bar'} role="img" aria-label={label}>
      {Array.from({ length: BAR_SQUARES }, (_, i) => (
        <span key={i} className={`sq ${!pending && bar?.colour && i < bar.filled ? bar.colour : ''}`} />
      ))}
    </span>
  );
}
