import { describe, expect, it } from 'vitest';
import { gameJobs } from '../src/sim/jobs/defs';
import { wageText } from '../src/ui/port/warehouse-model';

describe('wage line', () => {
  const defs = gameJobs();
  const job = defs.jobs[0];
  if (!job) throw new Error('no jobs');
  it('shows the base wage until the raise is earned', () => {
    expect(wageText(job)).toBe(`$${(job.wageCents / 100).toFixed(2)} a week`);
  });
  it('shows the raised wage once earned', () => {
    const { cents } = defs.rules.pay.raise;
    expect(wageText(job, cents)).toBe(
      `$${((job.wageCents + cents) / 100).toFixed(2)} a week (raised)`,
    );
  });
});
