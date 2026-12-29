import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, Observable, of, startWith, switchMap } from 'rxjs';
import { DailyGoalsService } from '../../services/daily-goals.service';
import { ButtonComponent } from '../button/button.component';
import { FormFieldComponent } from '../form-field/form-field.component';

@Component({
  selector: 'app-daily-goal-editor',
  imports: [ButtonComponent, FormFieldComponent],
  templateUrl: './daily-goal-editor.component.html',
  styleUrl: './daily-goal-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DailyGoalEditorComponent implements OnInit {
  readonly service = inject(DailyGoalsService);
  readonly taskId = input.required<string>();
  readonly saved = computed(() => this.service.goals().get(this.taskId())?.minimum ?? null);
  // Follows the confirmed minimum, but keeps the typed value after a failed save.
  readonly draft = linkedSignal(() => (this.taskId(), String(this.saved() ?? '')));
  readonly pending = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal('');
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('minimum');
  private readonly dueDays = toSignal(
    toObservable(this.taskId).pipe(
      switchMap((id) =>
        this.service.dueDays(id).pipe(
          // The schedule only adds a warning, so its failure must not block the form.
          catchError(() => of(null)),
          startWith(null),
        ),
      ),
    ),
    { initialValue: null },
  );
  readonly scheduleWarning = computed(() => {
    const days = this.dueDays();
    return days !== null && this.valid() && Number(this.draft()) > days
      ? `Według harmonogramu Habitiki to Daily wypada w tym tygodniu rzadziej (liczba dni: ${days}). Możesz mimo to zapisać minimum.`
      : null;
  });

  ngOnInit() {
    if (!this.service.accountId() && !this.service.loading()) this.service.load();
  }

  private valid() {
    return /^[1-7]$/.test(this.draft());
  }

  edit(event: Event) {
    this.draft.set((event.target as HTMLInputElement).value.trim());
    this.error.set(null);
    this.notice.set('');
  }

  save() {
    if (this.pending()) return;
    if (!this.valid()) {
      this.error.set('Podaj liczbę całkowitą od 1 do 7.');
      return;
    }
    this.run(this.service.save(this.taskId(), Number(this.draft())), 'Zapisano minimum.');
  }

  remove() {
    if (this.pending()) return;
    this.run(this.service.remove(this.taskId()), 'Usunięto minimum.', () =>
      this.field()?.nativeElement.focus(),
    );
  }

  // Closing the panel must not cancel a request that the server may already have accepted.
  private run(request: Observable<void>, notice: string, done?: () => void) {
    this.pending.set(true);
    this.error.set(null);
    this.notice.set('');
    request.pipe(finalize(() => this.pending.set(false))).subscribe({
      next: () => {
        this.notice.set(notice);
        done?.();
      },
      error: (error: unknown) =>
        this.error.set(
          error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
            ? error.error.error
            : 'Nie udało się zapisać zmiany. Spróbuj ponownie.',
        ),
    });
  }
}
