import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DailyGoal } from '../../models/habitica.model';

@Component({
  selector: 'app-daily-goal-bar',
  templateUrl: './daily-goal-bar.component.html',
  styleUrl: './daily-goal-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DailyGoalBarComponent {
  readonly name = input.required<string>();
  readonly goal = input.required<DailyGoal>();
  readonly loading = input(false);

  readonly progress = computed(() => {
    const { done, minimum } = this.goal();
    if (done === null) return null;
    const percent = Math.min(100, (done / minimum) * 100);
    return {
      percent,
      // ARIA requires the value to stay within the range; the text keeps the real count.
      value: Math.min(done, minimum),
      label: `${done} z ${minimum}`,
      level: percent >= 100 ? 'reached' : percent >= 50 ? 'halfway' : 'low',
    };
  });
}
