# STINNZO

Interactive automotive infotainment showroom, with a Next.js website and a separate offline exhibition experience.

## Repository layout

| Path | Purpose |
| --- | --- |
| `website/` | Next.js website deployed to Vercel |
| `website/app/studios/` | Interactive showroom shell and 3D cabin |
| `website/public/STINNZO-Experience.html` | Embedded web showroom runtime |
| `website/public/STINNZO-Showroom.zip` | Offline showroom distribution |
| `source/` | Editable offline exhibition source and packaging script |
| `STINNZO-Experience.html` | Standalone exhibition HTML |
| `START-HERE.txt` | Offline exhibition instructions |

The standalone and embedded HTML files are separate variants. Do not replace one with the other or delete offline assets merely because they are not imported by Next.js.

## Website development

Use Node.js 22, matching CI.

```sh
cd website
npm ci
npm run dev
```

Production build:

```sh
npm run build
npm start
```

## Offline exhibition

See [START-HERE.txt](START-HERE.txt). To package the editable offline source, run `python source/package.py` from the repository root. Output is written to `source/dist/`; this does not automatically update the deployed website.

## Verification before merging

- Run the locked-dependency production build.
- Verify the Vercel preview for the exact proposed commit.
- Test all five showroom experiences, including hardware configuration, cabin and software switching, comparison, and packaging.
- Check desktop and mobile layouts, browser console errors, loading and retry behavior.
- Keep browser verification separate from build success.

Do not remove assets or dependencies until their references, dynamic loading paths and offline distribution usage have been checked.
