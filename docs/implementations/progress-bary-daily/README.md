# Próba T1 na koncie Habitica

Skrypt `t1-odczyt.mjs` tylko pobiera dane. Zapisuje w `odczyty/` (poza Gitem) wyłącznie Daily
o nazwie zaczynającej się od `T1 `, godzinę początku dnia, strefę i czasy rozpoczęcia dni.
User ID i API Token są w Habitice w ustawieniach konta. Tokenu nie wklejaj do rozmowy.

Uruchomienie z katalogu `fe-angular-22`: `node docs/implementations/progress-bary-daily/t1-odczyt.mjs <nazwa>`.

## Dzień 1

1. Utwórz w Habitice cztery bardzo łatwe Daily, z dzisiejszą datą startu:
   - `T1 codziennie` — codziennie,
   - `T1 tydzien` — co tydzień: pon., śr., pt.,
   - `T1 co3dni` — co 3 dni,
   - `T1 miesiac` — co miesiąc.
2. Odczyt `1-start`.
3. Odhacz `T1 codziennie` w naszej aplikacji → odczyt `2-wykonane`.
4. Cofnij je w naszej aplikacji → odczyt `3-cofniete`.
5. Odhacz je w Habitice → odczyt `4-habitica`.
6. Cofnij je w Habitice i zostaw niewykonane na noc.

## Dzień 2, rano

7. Otwórz najpierw Habitikę. W oknie wczorajszych zadań zaznacz `T1 codziennie`
   i rozpocznij dzień → odczyt `5-za-wczoraj`.
8. Odhacz `T1 codziennie` za dzisiaj → odczyt `6-dzisiaj`.
9. Po sprawdzeniu wyników usuń cztery zadania testowe.

Odhaczenia zmieniają trochę punkty, a niewykonane zadania testowe mogą zabrać trochę zdrowia.

## Oczekiwany wynik

- odczyt 3 nie zawiera wpisu z odczytu 2, a odczyt 4 ma nowy wpis,
- odczyt 5: wpis z dzisiejszą datą jest wcześniejszy niż ostatni czas w `dayStarts`,
- odczyt 6: drugi wpis jest późniejszy niż ten czas,
- `mondayIsDue` i `mondayNextDue` zgadzają się z harmonogramem zadań.
