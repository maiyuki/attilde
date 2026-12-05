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

CloudFront komprimerar textfiler (HTML, CSS, JS, SVG). Det styrs av `cloudfront_compress` i modulen
`s3-static-website` (påslaget som standard).

Före första `terraform init` i `terraform/` efter december 2026: den gamla statusen pekar på
providern `template`, som inte finns för Apple-chip. Ta bort den ur statusen en gång:

```bash
cd terraform
aws s3 cp s3://maiyuki-tfstate-bucket/static-webpage/attilde state-backup.json
python3 -c "import json; s=json.load(open('state-backup.json')); s['resources']=[r for r in s['resources'] if r['type']!='template_file']; s['serial']+=1; json.dump(s,open('state-clean.json','w'),indent=2)"
aws s3 cp state-clean.json s3://maiyuki-tfstate-bucket/static-webpage/attilde && rm state-*.json
terraform init -upgrade
terraform plan   # ska bara visa import av livscykelregeln för loggarna
```

(`terraform state push` går inte, eftersom `init` stoppar på den gamla providern.)

Versionen som låg live före den nya sidan (maj 2026) finns i grenen `live-2026-05`.

## Kontaktformulär

Formuläret skickar till en Lambda-funktion som mejlar förfrågan till hello@attilde.com via SES.
Infrastrukturen ligger i `terraform/contact-form/` (egen state, rör inte S3/CloudFront).
Formulärets adress står i `website/src/site.json`. Spamskydd: dolt fält, minsta ifyllnadstid,
bara anrop från attilde.com och stopp för meddelanden med många länkar.
