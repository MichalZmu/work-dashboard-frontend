import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { DailyGoal, HabiticaTask } from '../../models/habitica.model';
import { DailyGoalsService } from '../../services/daily-goals.service';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { ProductivityService } from '../../services/productivity.service';
import { UserService } from '../../services/user.service';
import { HabiticaTasksComponent } from './habitica-tasks.component';

describe('Weekly goals on the Habitica page', () => {
  let fixture: ComponentFixture<HabiticaTasksComponent>;
  const daily = (id: string, extra: Partial<HabiticaTask> = {}): HabiticaTask => ({
    id,
    type: 'daily',
    text: `Daily ${id}`,
    notes: '',
    tags: [],
    value: 0,
    isDue: true,
    ...extra,
  });
  const changes$ = new Subject<any>();
  const goals = {
    goals: signal<ReadonlyMap<string, DailyGoal>>(new Map([['a', { minimum: 5, done: 3 }]])),
    accountId: signal('account'),
    loading: signal(false),
    failed: signal(false),
    load: jasmine.createSpy('load'),
    reset: jasmine.createSpy('reset'),
    dueDays: () => of(null),
  };
  const element = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    goals.failed.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DailyGoalsService, useValue: goals },
        {
          provide: HabticiaTasksService,
          useValue: {
            changes$,
            refreshTasks: () => {},
            getTasks: (_p: unknown, _s: unknown, type: string) =>
              of(
                type === 'dailys'
                  ? [daily('a'), daily('b'), daily('team', { unsupportedGroupTask: true })]
                  : [],
              ),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(HabiticaTasksComponent);
    fixture.detectChanges();
    goals.load.calls.reset();
    goals.reset.calls.reset();
  });
  const openDailies = () => {
    fixture.componentInstance.selectType('dailys');
    fixture.detectChanges();
  };

  it('shows a bar only for dailies with a minimum and never in the today view', () => {
    expect(goals.load).not.toHaveBeenCalled();
    openDailies();
    expect(goals.load).toHaveBeenCalledTimes(1);
    const rows = element().querySelectorAll('.task-row');
    expect(rows.length).toBe(3);
    expect(rows[0].querySelector('app-daily-goal-bar')!.textContent).toContain('3 z 5');
    expect(element().querySelectorAll('app-daily-goal-bar').length).toBe(1);
    fixture.componentInstance.selectToday();
    fixture.detectChanges();
    expect(element().querySelector('app-daily-goal-bar')).toBeNull();
  });

  it('reads progress again after a completion of a daily with a minimum', () => {
    openDailies();
    changes$.next({ id: 'b', completed: true });
    changes$.next({ id: 'a', priority: 1 });
    expect(goals.load).toHaveBeenCalledTimes(1);
    changes$.next({ id: 'a', completed: true });
    changes$.next({ id: 'a', completed: false });
    expect(goals.load).toHaveBeenCalledTimes(3);
  });

  it('keeps the list usable and offers a retry when progress fails', () => {
    openDailies();
    goals.failed.set(true);
    fixture.detectChanges();
    expect(element().querySelectorAll('.task-row').length).toBe(3);
    const retry = element().querySelector<HTMLButtonElement>('.goals-error button')!;
    retry.click();
    expect(goals.load).toHaveBeenCalledTimes(2);
  });

  it('forgets goals when the app or Habitica account changes', () => {
    (TestBed.inject(ProductivityService).accountChanged$ as Subject<void>).next();
    (TestBed.inject(UserService).integrationChanges$ as Subject<void>).next();
    expect(goals.reset).toHaveBeenCalledTimes(2);
  });

  it('offers the editor in details, except for group dailies', () => {
    openDailies();
    fixture.componentInstance.openTaskDetails('a');
    fixture.detectChanges();
    expect(document.querySelector('app-daily-goal-editor')).not.toBeNull();
    fixture.componentInstance.openTaskDetails('team');
    fixture.detectChanges();
    expect(document.querySelector('app-daily-goal-editor')).toBeNull();
    expect(document.querySelector('#unsupported-goal-heading')).not.toBeNull();
  });
});
