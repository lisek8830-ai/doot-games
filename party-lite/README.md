# Party Arena PL Lite — stan prac i wdrożenie

## Ustalenia
- Budżet 0 zł, bez laptopa podczas imprezy.
- Telewizor Samsung Tizen 3.0 (Chromium M47), przeglądarki telefonów jako kontrolery.
- Tylko lekkie quizy i gry towarzyskie; bez Retro Arcade, Pit Party i ciężkich efektów.
- Własna gałąź `party-arena-pl`; kod i licencja MIT projektu bazowego pozostają zachowane.
- Nie publikować kluczy, tokenów ani odpowiedzi graczy w repozytorium.

## Wynik audytu
Oryginał to Nuxt 4 / Vue 3, z opcjonalnym backendem Nitro, SQLite/libSQL i argon2id. Publiczna dokumentacja Samsunga identyfikuje Tizen 3.0 jako M47. Vue 3 wymaga nowszych funkcji JS, których nie można w pełni uzupełnić polifillem. Samo ustawienie targetu kompilacji nie rozwiązuje problemu. Pełny Nuxt nie jest gotowym statycznym wdrożeniem na Pages: trzeba uniezależnić rozgrywkę od endpointów kont, zapisów, uploadów oraz SSR. Dokumentacja wskazuje, że stan rozgrywki jest publikowany w CLASP, jednak nie dowodzi kompatybilności SDK na M47.

Źródła:
- https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html
- https://vuejs.org/about/faq
- README.md, docs/deploy.md, docs/clasp-primer.md, packages/engine/src/relay.ts

## Etap 1 — ekran testowy
`party-lite/index.html`: niezależny ekran HTML/CSS/ES5 z polskim quizem 5 pytań. Rozpoznaje WebSocket, Proxy i Promise, testuje WSS oraz przesłanie komunikatu pomiędzy dwoma klientami CLASP w osobnej losowej przestrzeni nazw (TTL 60 s). Nie korzysta z danych użytkowników, nie zapisuje kont. Sterowanie kierunkami pilota. Nie jest pełną grą online; quiz działa lokalnie i nie jest jeszcze połączony z silnikiem Doot.

Testy: składnia JS i wynik quizu 5/5 sprawdzone w Node z atrapą DOM. Próba testowania przeglądarką Chromium w środowisku roboczym nie powiodła się, ponieważ brakowało binarnego silnika. Test CLASP, fizyczny telewizor i multiplayer pozostają niezweryfikowane.

## Uruchomienie bez kosztów — wyłącznie test
Cloudflare Pages: połączyć repozytorium z projektem Pages, wybrać gałąź `party-arena-pl`, preset None, puste pole build command, katalog publikacji `party-lite` (root repo). Po otwarciu linku użyć „Sprawdź połączenie z grą” i „Pokaż raport”. Nie wdraża to oryginalnego Nuxt; jedynie ekran testowy.

## Następne kroki
1. Odczytać wynik CLASP na M47; jeśli SDK nie uruchamia się, zaprojektować lekki host TV z mostem synchronizacji, bez Vue 3 po stronie TV.
2. Dostosować host i telefony do tej samej sesji Doot bez zmieniania kontraktu pokojów i ujawniania kluczy odpowiedzi wcześniej.
3. Uruchomić pierwszą właściwą polską grę wieloosobową, sprawdzić dwa niezależne telefony, ponowne dołączenie, zegary, wyniki.
4. Spolszczyć kolejne lekkie gry i ich treści; zachować logikę oryginalnych modułów oraz licencję.
5. Zweryfikować praktyczne limity bezpłatnego hostingu i relay. Nie kupować płatnych usług.

## Katalog wstępny
W rejestrze na dzień audytu figurują 38 typów, razem z szablonami, grami zręcznościowymi i własną kompozycją. To nie jest liczba gotowych polskich gier. Pierwsze do lokalizacji: Guess (zgadywanie), Poll (głosowanie), Rate (ocena), Quip Clash (zabawne odpowiedzi), Mad Libs (uzupełnij historię), Fib Finder (fałszywa odpowiedź), Hivemind (wspólne skojarzenia), Most Likely (kto najprędzej), Ballpark (szacowanie), Quiz or Die (quiz eliminacyjny), Type the Answer (wpisz odpowiedź), Would You Rather (co wolisz), Categories (kategorie), Survey (sonda), Wager (zakład punktowy), Story Chain (historia łańcuchowa), Wavelength (skala skojarzeń), Bingo (bingo).
