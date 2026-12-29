import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { DailyGoal } from '../../models/habitica.model';
import { DailyGoalsService } from '../../services/daily-goals.service';
import { DailyGoalEditorComponent } from './daily-goal-editor.component';

describe('DailyGoalEditorComponent', () => {
  let fixture: ComponentFixture<DailyGoalEditorComponent>;
  const service = () => ({
    goals: signal<ReadonlyMap<string, DailyGoal>>(new Map()),
    accountId: signal<string | null>('account'),
    loading: signal(false),
    failed: signal(false),
    load: jasmine.createSpy('load'),
    save: jasmine.createSpy('save').and.returnValue(of(undefined)),
    remove: jasmine.createSpy('remove').and.returnValue(of(undefined)),
    dueDays: jasmine.createSpy('dueDays').and.returnValue(of(3)),
  });
  let goals: ReturnType<typeof service>;
  const element = () => fixture.nativeElement as HTMLElement;
  const field = () => element().querySelector('input')!;
  const button = (name: string) =>
    [...element().querySelectorAll('button')].find((item) => item.textContent!.trim() === name)!;
  const type = (value: string) => {
    field().value = value;
    field().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const click = (name: string) => {
    button(name).click();
    fixture.detectChanges();
  };
  const create = () => {
    fixture = TestBed.createComponent(DailyGoalEditorComponent);
    fixture.componentRef.setInput('taskId', 'a');
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  };

  beforeEach(() => {
    goals = service();
    TestBed.configureTestingModule({
      providers: [{ provide: DailyGoalsService, useValue: goals }],
    });
  });

  it('rejects values outside 1–7 and saves a valid minimum', () => {
    create();
    expect(goals.load).not.toHaveBeenCalled();
    expect(button('Usuń minimum')).toBeUndefined();
    for (const value of ['', '0', '8', '2.5']) {
      type(value);
      click('Zapisz minimum');
      expect(element().textContent).toContain('Podaj liczbę całkowitą od 1 do 7.');
      expect(field().getAttribute('aria-invalid')).toBe('true');
    }
    expect(goals.save).not.toHaveBeenCalled();
    type('3');
    expect(field().getAttribute('aria-invalid')).toBeNull();
    click('Zapisz minimum');
    expect(goals.save).toHaveBeenCalledOnceWith('a', 3);
    expect(element().textContent).toContain('Zapisano minimum.');
  });

  it('warns about a rarer schedule without blocking the save', () => {
    create();
    type('3');
    expect(element().textContent).not.toContain('wypada w tym tygodniu rzadziej');
    type('5');
    expect(element().textContent).toContain('liczba dni: 3');
    click('Zapisz minimum');
    expect(goals.save).toHaveBeenCalledOnceWith('a', 5);
  });

  it('works without schedule data', () => {
    goals.dueDays.and.returnValue(throwError(() => new Error('offline')));
    create();
    type('7');
    expect(element().querySelector('.goal-warning')!.textContent).toBe('');
    click('Zapisz minimum');
    expect(goals.save).toHaveBeenCalled();
  });

  it('keeps the typed value after errors and ignores repeated clicks while saving', () => {
    goals.goals.set(new Map([['a', { minimum: 4, done: 2 }]]));
    create();
    expect(field().value).toBe('4');
    const request = new Subject<void>();
    goals.save.and.returnValue(request);
    type('2');
    click('Zapisz minimum');
    expect(button('Zapisywanie…').disabled).toBeTrue();
    fixture.componentInstance.save();
    fixture.componentInstance.remove();
    expect(goals.save).toHaveBeenCalledTimes(1);
    expect(goals.remove).not.toHaveBeenCalled();
    request.error(new HttpErrorResponse({ status: 409, error: { error: 'Konto zmieniło się.' } }));
    fixture.detectChanges();
    expect(element().textContent).toContain('Konto zmieniło się.');
    expect(field().value).toBe('2');
    goals.save.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    click('Zapisz minimum');
    expect(element().textContent).toContain('Nie udało się zapisać zmiany.');
    goals.save.and.returnValue(throwError(() => new Error('unexpected')));
    click('Zapisz minimum');
    expect(element().textContent).toContain('Nie udało się zapisać zmiany.');
  });

  it('removes a minimum and returns focus to the field', () => {
    goals.goals.set(new Map([['a', { minimum: 4, done: 2 }]]));
    create();
    document.body.appendChild(element());
    goals.remove.and.callFake(() => {
      goals.goals.set(new Map());
      return of(undefined);
    });
    click('Usuń minimum');
    expect(goals.remove).toHaveBeenCalledOnceWith('a');
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(element().textContent).toContain('Usunięto minimum.');
    // The panel may close before the server confirms.
    goals.accountId.set(null);
    fixture.detectChanges();
    expect(() => fixture.componentInstance.remove()).not.toThrow();
  });

  it('reads goals when opened first and offers a retry', () => {
    goals.accountId.set(null);
    create();
    expect(goals.load).toHaveBeenCalledTimes(1);
    expect(element().textContent).toContain('Wczytywanie minimum…');
    goals.failed.set(true);
    fixture.detectChanges();
    click('Spróbuj ponownie');
    expect(goals.load).toHaveBeenCalledTimes(2);
    goals.loading.set(true);
    create();
    expect(goals.load).toHaveBeenCalledTimes(2);
  });
});
