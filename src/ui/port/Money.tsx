import { formatCents } from '../../sim/economy/knowledge';

/**
 * A ledger figure: the dollars, and the cents set small and raised as a clerk would write them.
 * The text is unchanged ("$1,234.56"), since the dot sits inside the cents span.
 */
export function Money({ cents }: { cents: number }) {
  const text = formatCents(cents);
  const dot = text.lastIndexOf('.');
  if (dot < 0) return <>{text}</>;
  return (
    <span class="money">
      {text.slice(0, dot)}
      <span class="money-cents">{text.slice(dot)}</span>
    </span>
  );
}
