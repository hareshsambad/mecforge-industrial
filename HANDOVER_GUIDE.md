# Kriston website: how to change things

Every push to the `main` branch on GitHub puts the site live on Vercel in a minute or two.

## Contact details and company facts

Open `src/data/site.ts`.

- `phone`, `phoneDisplay`, `whatsapp`: used in every button. `whatsapp` is the number with country code and no `+`.
- `email` and `address`: empty for now, so the site hides them. Fill them in and they appear.
- `person`: the name in "Talk to ...".
- `capacity`: pistons per month. The home page, About page and the order-size slider all use it.

## Pistons

Open `src/data/pistons.ts`. Each piston has a name, a short line, a description and a list of specs. Change the text and save.

### Add a new piston

1. Add its measurements to `scripts/piston-specs.mjs`. Copy the closest existing piston and change the numbers.
2. Run `npm run models -- your-name`. This makes the 3D file.
3. Run `npm run dev`, and in a second window `npm run stills -- your-name`. This makes the pictures.
4. Copy an entry in `src/data/pistons.ts` and set `model` to `your-name`.

### Make a 3D piston exact

`k76` follows the workshop photos of the 76 mm piston. The others follow product photos, so their proportions are close but not exact. With real drawings, put the true sizes in `scripts/piston-specs.mjs` and repeat steps 2 and 3.

### Add real photos

Put them in `public/photos/` and add a `photos` list to the piston, as the 76 mm piston does.

## Enquiries

The quote form opens WhatsApp with the message already written, so nothing needs setting up.

To also receive enquiries by email:

1. Get a free access key from web3forms.com for the address that should receive them.
2. In Vercel, open the project, then Settings, Environment Variables. Add `WEB3FORMS_ACCESS_KEY`.
3. Redeploy. A "Send by email" button appears on the form.

## Your own domain

1. Buy the domain.
2. In Vercel, open the project, then Settings, Domains, and add it. Vercel shows the DNS records to copy to the domain company.
3. Add an environment variable `NEXT_PUBLIC_SITE_URL` with the full address, for example `https://example.com`, and redeploy. Google and link previews use it.
