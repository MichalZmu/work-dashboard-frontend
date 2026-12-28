import { TestBed } from '@angular/core/testing';
import { DailyGoalBarComponent } from './daily-goal-bar.component';

describe('DailyGoalBarComponent', () => {
  const render = (done: number | null, minimum: number, loading = false) => {
    const fixture = TestBed.createComponent(DailyGoalBarComponent);
    fixture.componentRef.setInput('name', 'Trening');
    fixture.componentRef.setInput('goal', { done, minimum });
    fixture.componentRef.setInput('loading', loading);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  for (const [done, minimum, level, width] of [
    [0, 5, 'low', '0%'],
    [2, 5, 'low', '40%'],
    [2, 4, 'halfway', '50%'],
    [3, 5, 'halfway', '60%'],
    [4, 5, 'halfway', '80%'],
    [5, 5, 'reached', '100%'],
    [6, 5, 'reached', '100%'],
  ] as const) {
    it(`shows ${done} of ${minimum} as ${level}`, () => {
      const element = render(done, minimum);
      const bar = element.querySelector('[role=progressbar]')!;
      const fill = element.querySelector<HTMLElement>('.goal-fill')!;
      expect(fill.classList).toContain(level);
      expect(fill.style.width).toBe(width);
      expect(element.querySelector('.goal-value')!.textContent).toContain(`${done} z ${minimum}`);
      expect(!!element.querySelector('svg')).toBe(level === 'reached');
      expect(bar.getAttribute('aria-label')).toBe('Postęp tygodniowy: Trening');
      expect(bar.getAttribute('aria-valuenow')).toBe(String(Math.min(done, minimum)));
      expect(bar.getAttribute('aria-valuemax')).toBe(String(minimum));
      expect(bar.getAttribute('aria-valuetext')).toBe(
        `${done} z ${minimum}${level === 'reached' ? ', minimum osiągnięte' : ''}`,
      );
    });
  }

  it('never presents an unknown count as zero', () => {
    const element = render(null, 3);
    expect(element.querySelector('[role=progressbar]')).toBeNull();
    expect(element.textContent).toContain('Brak danych o postępie');
    expect(render(null, 3, true).textContent).toContain('Wczytywanie postępu');
  });
});
