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

`deploy` bygger sidan, synkar `dist/` till S3-bucketen `attilde.com` (filer som inte längre finns tas bort)
och tömmer CloudFront-cachen. Bucketen har versionshantering, så äldre filer går att återställa.

Versionen som låg live före den nya sidan (maj 2026) finns i grenen `live-2026-05`.
