# Deploying Premium Squares

Everything runs on free plans.

| Part     | Host               | Notes                                            |
|----------|--------------------|--------------------------------------------------|
| Website  | Vercel             | Static files served from Vercel's network        |
| API      | Vercel             | One function under `/api`, same address as the site |
| Database | MongoDB Atlas (M0) | Already set up                                   |
| Images   | Cloudinary         | Already set up                                   |

The website and the API share one address (for example
`https://premium-squares.vercel.app` and `https://premium-squares.vercel.app/api`).
That is why admin sign-in works straight away, with or without a custom domain.

How it is wired:

- `vercel.json` builds the website (`frontend/`), sends `/api/*` to `api/index.js`,
  and sends every other address to `index.html`.
- `api/index.js` runs the same Express app as `backend/` and reuses one database
  connection between requests.
- The function runs in Mumbai (`bom1`). If the Atlas cluster is in another region,
  change `regions` in `vercel.json` to the closest one.

---

## 1. MongoDB Atlas: allow Vercel to connect

Vercel has no fixed IP address.

Atlas → **Network Access** → **Add IP Address** → **Allow access from anywhere**
(`0.0.0.0/0`). The database is still protected by its username and password.

## 2. Create the Vercel project

1. Sign in at https://vercel.com with GitHub.
2. **Add New** → **Project** → import `Premium-Squares`.
3. Leave **Root Directory** and the build settings as they are; `vercel.json` sets them.
4. Open **Environment Variables** and add the values below. The quickest way is to
   paste the whole contents of `backend/.env.vercel` into the first field: Vercel
   fills in every row. (`npm run vercel-env` in `backend/` writes that file from
   your local `.env`. It is ignored by Git.)

   | Name | Value |
   |------|-------|
   | `MONGODB_URI` | the Atlas connection string |
   | `JWT_SECRET` | at least 32 random characters |
   | `WHATSAPP_NUMBER` | digits only, with country code |
   | `STORAGE_PROVIDER` | `cloudinary` |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from the Cloudinary dashboard |
   | `CLOUDINARY_FOLDER` | `premium-squares/properties` |
   | `UPLOAD_MAX_FILE_MB` | `4` |
   | `JWT_EXPIRES_IN` | `8h` |

5. **Deploy**.

## 3. Check it works

Replace the address with the one Vercel shows.

- `https://<your-site>.vercel.app` opens and property listings load.
- `https://<your-site>.vercel.app/api/health` answers "connected".
- `https://<your-site>.vercel.app/admin`: sign in, edit a property, upload a photo.
- **Settings → Enquiry emails**: enter the Gmail address and app password, save,
  then **Send a test email**.

## 4. Custom domain (optional)

Vercel project → **Settings** → **Domains** → add `premiumsquares.in` and
`www.premiumsquares.in`, and set `www` to redirect to `premiumsquares.in`.

At GoDaddy → `premiumsquares.in` → **DNS**, delete the default "Parked" **A** record
for `@` and the default **CNAME** for `www`, then add the records Vercel shows
(usually an **A** record for `@` and a **CNAME** for `www`). HTTPS is issued
automatically.

Then add one more environment variable in Vercel and redeploy, so the link inside
enquiry emails uses the domain:

| Name | Value |
|------|-------|
| `ADMIN_URL` | `https://premiumsquares.in/admin` |

---

## Limits to know about

- **Photo size.** Vercel accepts requests up to about 4.5 MB. The admin portal
  shrinks larger photos in the browser before uploading (2560 px on the long side),
  and sends one photo per request, so this is not normally noticed.
- **First request after a quiet period** takes a second or two while the function
  starts. There is no long sleep.
- **Sign-in attempt limits** are counted per function instance, so they are less
  strict than on a single always-on server.
- **Vercel's free (Hobby) plan is for non-commercial use.** A business website may
  need the paid plan; check Vercel's current terms.
- **One database for local and live.** `backend/.env` points at the same Atlas
  database the live site uses, so changes made while developing locally appear on
  the live website.

## Updating the site

Push to `main`. Vercel rebuilds and publishes automatically.
