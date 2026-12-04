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

Versionen som låg live före den nya sidan (maj 2026) finns i grenen `live-2026-05`.
