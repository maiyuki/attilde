# attilde.com

| Mapp | Innehåll |
|---|---|
| `website/` | Webbplatsen. Se [website/README.md](website/README.md). |
| `terraform/` | S3, CloudFront, certifikat och DNS för attilde.com. |

## Publicera

Kräver Node och AWS CLI med behörighet till kontot.

```bash
cd website
npm run deploy
```

`deploy` (deploy.sh) bygger sidan, laddar upp `dist/` till S3-bucketen `attilde.com` (filer som inte längre finns tas bort)
och tömmer CloudFront-cachen. Sidor kontrolleras alltid på nytt av webbläsaren, och bilder, CSS och JS får
en versionsmärkning (`?v=`) så att besökare aldrig får en blandning av gamla och nya filer.
Bucketen har versionshantering, så äldre filer går att återställa.

CloudFront komprimerar textfiler (HTML, CSS, JS, SVG). Det är påslaget med AWS CLI eftersom
modulen `s3-static-website` saknar `compress = true` i `default_cache_behavior`. Lägg till det i
modulen innan nästa `terraform apply` i `terraform/`, annars stängs komprimeringen av igen.

Versionen som låg live före den nya sidan (maj 2026) finns i grenen `live-2026-05`.

## Kontaktformulär

Formuläret skickar till en Lambda-funktion som mejlar förfrågan till hello@attilde.com via SES.
Infrastrukturen ligger i `terraform/contact-form/` (egen state, rör inte S3/CloudFront).
Formulärets adress står i `website/src/site.json`. Spamskydd: dolt fält, minsta ifyllnadstid,
bara anrop från attilde.com och stopp för meddelanden med många länkar.
