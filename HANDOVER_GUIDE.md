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

A piston with a `regular` size stands in the line-up at the top of the home page and under "Sizes we make every month". The others are listed as types made to order.

### Add a new piston

1. Add its measurements to `scripts/piston-specs.mjs`. Copy the closest existing piston and change the numbers.
2. Run `npm run models -- your-name`. This makes the 3D file.
3. Run `npm run dev`, and in a second window `npm run stills -- your-name`. This makes the pictures.
4. Copy an entry in `src/data/pistons.ts` and set `model` to `your-name`. For a size made every month, set `regular` too, then run `npm run stills` once more so the line-up picture matches.

### Make a 3D piston exact

The 76, 80, 85, 87.5, 102 and 144.3 mm pistons were measured from workshop photos, so heights and groove positions can be a millimetre or two out. The 95 mm piston is the 102 mm design made smaller, because its photo folder held the 102 mm photos. The 144.3 mm piston measured close to 114.3 mm in its photos and is drawn at that size; check the label. The other types follow product photos. With real drawings, put the true sizes in `scripts/piston-specs.mjs` and repeat steps 2 and 3.

### Add real photos

Put them in `public/photos/` and add a `photos` list to the piston, as the 76 mm piston does.

## The client panel

The panel is at `/admin` on the website. Log in with the email and password set in Vercel.

- Every quote form sent on the website appears by itself. The list checks for new ones every 20 seconds.
- Change the status in the list, or open a client and move the piston: New, Pending, Fulfilled, Shipped, Complete.
- Edits save by themselves when you leave a box.
- Use **Add client** for people who call or write on WhatsApp first. The website cannot see those by itself.
- Days follow Indian time.

### How it is put together

The website and the panel are one Vercel project. The backend in `backend/` (NestJS) is a second Vercel project with a Postgres database. The website passes `/api/...` to the backend.

### Setting it up on Vercel (once)

1. **Backend project.** Add New, Project, pick this GitHub repository again, name it `kriston-backend`, and set **Root Directory** to `backend`.
2. **Database.** In that project open Storage, create a **Neon** Postgres database and connect it. This adds `DATABASE_URL` for you.
3. **Login.** In that project, Settings, Environment Variables, add:
   - `ADMIN_EMAIL`: the login email
   - `ADMIN_PASSWORD`: 10 characters or more, not used anywhere else
   - `SESSION_SECRET`: any random text of 32 characters or more
4. Redeploy the backend. Opening its address should show `{"ok":true}`.
5. **Connect the website.** In the website project add `API_URL` with the backend address, for example `https://kriston-backend.vercel.app`, and redeploy.

Until step 5 is done, the quote form keeps working through WhatsApp only.

To change the password, change `ADMIN_PASSWORD` in the backend project and redeploy. Everyone is logged out.

### Running it on your own computer

1. In `backend/`: `npm install`, copy `.env.example` to `.env`, fill in the first three values, then `npm run dev`. No database is needed; it keeps a local one in `backend/.data`.
2. In the main folder: create `.env.local` with `API_URL=http://localhost:4000`, then `npm run dev`.

`npm test` in `backend/` checks login, privacy, filters and saving.

## Your own domain

1. Buy the domain.
2. In Vercel, open the project, then Settings, Domains, and add it. Vercel shows the DNS records to copy to the domain company.
3. Add an environment variable `NEXT_PUBLIC_SITE_URL` with the full address, for example `https://example.com`, and redeploy. Google and link previews use it.
