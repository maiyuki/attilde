# Attilde webbplats

Statisk webbplats på svenska (`/`) och engelska (`/en/`), publicerad på https://attilde.com.

## Struktur

```
src/
  page.html        mall för startsidan, gemensam för alla språk
  404.html         sida för adresser som inte finns (visar alla språk)
  locales/sv.json  all svensk text
  locales/en.json  all engelsk text (samma nycklar som sv.json)
  style.css        all design
  site.js          meny som döljs vid scroll och knapp till toppen
  images/          bilder
build.mjs          bygger dist/ från src/
dist/              genererad, checkas inte in
```

## Ändra och bygga

1. Ändra text i `src/locales/*.json`, struktur i `src/page.html` och design i `src/style.css`.
2. Kör `npm run build` (eller `node build.mjs`). Inga beroenden behövs.

Projektens stadie i Attilde Labs anges i `toolStages` i `src/site.json`: `need`, `poc`, `beta` eller `ga`.
Stadiet styr både stämpeln och tidslinjen på båda språken. Stämplarnas text står under `tools.stages` i språkfilerna.
Ett projekt kan ha en egen stämpeltext i fältet `stamp`, som Porthem: i beta men utan användare än.

Bygget stoppar om språkfilerna inte har samma nycklar, så att ingen text saknas på något språk.
Ett nytt språk läggs till som en ny fil i `src/locales/` med `"dir": "<kod>/"`.

## Publicera

Se README i repots rot.
