# WorkPulse

Otwórz docs/index.html w przeglądarce. Testy uruchom poleceniem `node --test`. GitHub Pages publikuje folder docs z gałęzi main. Dane użytkownika pozostają w localStorage przeglądarki. Aplikacja przechowuje jeden plan, bez synchronizacji.

Data oznacza pierwszy dzień prognozy. Podaj wynik za okres przed nim oraz przepracowane dni. Do 480 minut dziennie doliczamy przepracowane nadgodziny podane w godzinach. W korekcie minutowej odejmij przerwy, postoje i skrócenia. Jeśli wcześniej uwzględniono w niej nadgodziny, przenieś je do nowego pola. Przy przesuwaniu planu na późniejszą datę sprawdź czas i zaktualizuj wynik historyczny.

Minuty normowe = suma sztuk każdego artykułu pomnożonych przez odpowiedni czas na sztukę. Wydajność = 100 × minuty normowe / minuty netto. Czas pracy netto pomija przerwy, postoje i awarie. Nie dodawaj tego samego zatrzymania w dwóch miejscach. Szacunek nie uwzględnia nieznanych reguł zakładu.

Polskie święta według [ustawy o dniach wolnych od pracy](https://isap.sejm.gov.pl/isap.nsf/download.xsp/WDU20250000296/O/D20250296.pdf). Grafik można korygować ręcznie.
