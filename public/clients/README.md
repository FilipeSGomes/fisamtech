# Client logos

Drop logo files here, then wire the path in `src/lib/config/index.ts` (`FISAM_CLIENTS[].logo`).

## Prefeitura de Salvador

1. Save the file as one of:
   - `public/clients/salvador.webp` (preferred)
   - `public/clients/salvador.png`
   - `public/clients/salvador.svg`
2. In `FISAM_CLIENTS`, set the Salvador entry:
   ```ts
   logo: "/clients/salvador.webp",
   ```
3. Prefer a transparent background, roughly square or wide lockup, light-friendly (home cards sit on a light section).

## Other entities

Same pattern: `public/clients/<id>.webp` + add/update the entry in `FISAM_CLIENTS` (id, name, logo, caseKey).
Add i18n under `cases.<caseKey>` and `casesHome` if you need case-page copy.
