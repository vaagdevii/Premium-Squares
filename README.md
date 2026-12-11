# Premium Squares

A premium real estate website for showcasing properties and capturing customer enquiries.

> **Status:** the public website (home, listing, property details, compare, contact),
> the REST API, and the admin portal are built. The privacy and terms pages await
> wording from the business, and a deployment guide is still to come.

## Technology

| Layer    | Stack                                                                          |
|----------|--------------------------------------------------------------------------------|
| Frontend | Angular 19 (standalone components, server-side rendering, SCSS, signals)        |
| Backend  | Node.js, Express 5, MongoDB with Mongoose, zod validation                       |
| Security | JWT in an httpOnly cookie, bcrypt, Helmet, CORS allow-list, rate limiting       |
| Images   | Pluggable storage: local folder for development, Cloudinary for production     |

Angular 19 LTS is used because it supports Node 20. Angular 20 and newer need Node 20.19+.

## Folder structure

```
Premium-Squares/
├── frontend/
│   ├── public/images/        Site photos (hero, about, founder, partners)
│   └── src/app/
│       ├── core/             config, models, services, guards, interceptors, utils
│       ├── shared/           reusable components, pipes, directives
│       ├── layouts/          frame for the public website
│       └── features/
│           ├── home/
│           ├── properties/
│           ├── property-details/
│           ├── compare/
│           ├── contact/
│           ├── admin/        lazy loaded; never downloaded by public visitors
│           └── placeholder/  holding page for the privacy and terms routes
├── backend/
│   ├── .env.example
│   ├── tests/                API tests (npm test)
│   └── src/
│       ├── config/ controllers/ middleware/ models/
│       ├── routes/ services/ validators/ utils/ scripts/
│       ├── app.js
│       └── server.js
├── README.md
└── .gitignore
```

## Requirements

- Node.js 20 or newer, npm 10 or newer
- MongoDB. For development none is needed: see "Database" below.

## Quick start

Open two terminals.

**Terminal 1, the API:**

```bash
cd backend
npm install
npm run seed
npm run dev
```

**Terminal 2, the website:**

```bash
cd frontend
npm install
npm start
```

| Address                               | What it is        |
|---------------------------------------|-------------------|
| http://localhost:4200                 | Public website    |
| http://localhost:4200/admin           | Admin portal      |
| http://localhost:4000/api/health      | API health check  |

If you started the API before pulling new code, stop it and start it again. `npm run dev`
restarts on changes by itself; `npm start` does not.

## Environment variables

Copy `backend/.env.example` to `backend/.env`. The file is never committed.

| Variable | Purpose |
|---|---|
| `PORT` | Port for the API (default 4000) |
| `PUBLIC_API_URL` | Public address of the API; used in links to locally stored images |
| `MONGODB_URI` | MongoDB connection string |
| `USE_MEMORY_DB` | Development only. `true` runs a local database with no install |
| `JWT_SECRET` | At least 32 random characters |
| `JWT_EXPIRES_IN` | Session length, for example `8h` |
| `COOKIE_SAMESITE` | `lax` (default), `strict` or `none` |
| `FRONTEND_URL` | Origins allowed to call the API, comma separated |
| `WHATSAPP_NUMBER` | Digits only with the country code, for example `919876543210` |
| `ADMIN_URL` | Address of the admin portal, used for the link in each email |
| `STORAGE_PROVIDER` | `local` or `cloudinary` |
| `UPLOAD_MAX_FILE_MB` | Largest image accepted (default 8) |
| `CLOUDINARY_*` | Cloud name, API key, API secret, folder |
| `SEED_ADMIN_*` | Name, email and password for the admin created by the seed script |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Frontend public configuration lives in `frontend/src/environments/`. It holds the API
address only. No secrets belong there.

## Database

**Development without installing anything.** Leave `MONGODB_URI` empty and set
`USE_MEMORY_DB=true`. The API starts its own MongoDB and keeps the data in
`backend/.data/`, so it survives restarts. The first start downloads the database
program once. Delete `backend/.data/` to start from empty.

Only one process can use that database at a time. Stop the API before running
`npm run seed`, and start it again afterwards.

**MongoDB Atlas (recommended for production, free tier available).**

1. Create a free cluster at mongodb.com/atlas.
2. Add a database user, and allow your server's IP address.
3. Copy the connection string into `MONGODB_URI`.

`USE_MEMORY_DB` is ignored when `NODE_ENV=production`.

## Creating the admin account

```bash
cd backend
npm run create-admin
```

You are asked for a name, email and password. The account is created in whichever
database `MONGODB_URI` points to, so this is the command to use on the real server.
It works in production, adds no sample data, and never writes the password to a file.
Run it again with the same email to reset the password.

## Sample data for development

```bash
npm run seed              # create or update the admin, add sample properties
npm run seed -- --admin   # admin only
npm run seed -- --reset   # remove existing sample properties first
```

The seed script is for development only and refuses to run in production. It also
creates an admin from `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`
in `backend/.env`. On a real server use `npm run create-admin` instead.

Password rules: at least 10 characters with an upper-case letter, a lower-case letter
and a number.

Sample properties are flagged `isSample` and labelled "Sample listing" on the site.
The seed script never touches real properties. Remove the samples from the admin
portal once real properties are added.

## Property photos

Photos are managed in the admin portal, under **Properties → Add property → Photos**.
An admin can upload from the computer, or paste an image's web address, then choose
the cover photo, reorder, describe and remove photos.

Only the address of each photo is stored in MongoDB. The files live with the storage
provider.

| Provider | Setting | Use for |
|---|---|---|
| Local folder | `STORAGE_PROVIDER=local` | Development. Files go to `backend/uploads/` |
| Cloudinary | `STORAGE_PROVIDER=cloudinary` | Production. Free plan, no card required |

**Switching to Cloudinary**

1. Create a free account at cloudinary.com.
2. From the dashboard copy the cloud name, API key and API secret into `backend/.env`.
3. Set `STORAGE_PROVIDER=cloudinary` and restart the API.

Cloudinary photos are resized and converted to a modern format automatically when
shown, so phones never download a full-size image.

Uploads are limited to JPG, PNG, WebP and AVIF, 8 MB each, 10 per upload and 30 per
property. The file's real content is checked, not just its name.

To add another provider, create a file in `backend/src/services/storage/` that exports
`name`, `prefix`, `save` and `remove`, and list it in `storage/index.js`.

### Hero and about photos

The hero and about images are part of the site design and live in
`frontend/public/images/`. Use these exact names; a neutral placeholder is shown for
any that are missing.

| Folder   | File name   |
|----------|-------------|
| `hero/`  | `hero.jpg`  |
| `about/` | `about.jpg` |

## Site content: founder and partners

Managed in the admin portal under **Site content**.

- **Founder.** Name, role, message and photo. Leave a blank line between paragraphs
  of the message. The section appears on the home page once a name or message is
  saved.
- **Partners.** Up to 24, each with a name, a logo and an optional website. Use the
  arrows to change the order. The home page adjusts to the number of partners: a few
  are shown large, many are shown smaller in tidy rows. With no partners the section
  and its menu link are hidden.

Photos and logos are uploaded through the same storage provider as property photos.
With Cloudinary they are kept in a `site` folder beside the property folder. A photo
that is replaced or removed is deleted from storage when the change is saved.

## Enquiry emails

Every enquiry is saved and shown in the admin portal under **Enquiries**. When mail is
set up, a copy is also emailed to the enquiry inbox. Replying to that email writes to
the person who enquired.

Email is set up in the admin portal, not in a file: **Settings → Enquiry emails**.

1. In the Google account that will send the emails, turn on 2-Step Verification and
   create an app password at https://myaccount.google.com/apppasswords.
2. In the admin portal enter the Gmail address and the 16-letter app password, and
   optionally the addresses that should receive enquiries.
3. Save. The details are checked with Gmail before they are stored. Then use
   **Send a test email**.

The app password is stored encrypted in the database (the key is derived from
`JWT_SECRET`) and is never sent back to the browser. If `JWT_SECRET` changes, enter
the app password again. An enquiry is never lost if the email fails: it stays in
the portal, marked "Email failed".

## Admin account and password

- **First time:** when the database has no admin account, the sign-in page
  (`/admin/login`) shows a "Create the admin account" form instead. It stops working
  as soon as one admin exists.
- **Change password:** **Settings → Change password**. Other signed-in devices are
  signed out.
- **Forgotten password:** run `npm run create-admin` in `backend` with the same email.

## API overview

Every response uses the same shape:

```json
{ "success": true, "message": "...", "data": {} }
{ "success": false, "message": "...", "error": "CODE", "details": [] }
```

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/login` | Public, rate limited |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Admin |
| GET | `/api/properties` | Public. Filters: `q`, `location`, `type`, `status`, `minPrice`, `maxPrice`, `beds`, `bedsMin`, `sort`, `page`, `limit` |
| GET | `/api/properties/featured` | Public |
| GET | `/api/properties/locations` | Public |
| GET | `/api/properties/:slug` | Public |
| GET | `/api/properties/:slug/similar` | Public |
| GET | `/api/properties/id/:id` | Admin |
| POST | `/api/properties` | Admin |
| PUT | `/api/properties/:id` | Admin |
| DELETE | `/api/properties/:id` | Admin |
| PUT | `/api/properties/featured/order` | Admin |
| POST | `/api/uploads/images` | Admin, rate limited. `?area=site` for founder and partner images |
| GET | `/api/site` | Public. Founder, partners and WhatsApp number |
| PUT | `/api/site/founder` | Admin |
| PUT | `/api/site/partners` | Admin |
| GET | `/api/site/mail` | Admin. Whether enquiry email is set up |
| PUT | `/api/site/mail` | Admin. Save the Gmail address, app password and inbox |
| DELETE | `/api/site/mail` | Admin. Turn enquiry emails off |
| GET | `/api/auth/setup` | Whether the first admin account still has to be created |
| POST | `/api/auth/setup` | Create the first admin account (only when none exists) |
| POST | `/api/auth/password` | Admin. Change your password |
| POST | `/api/site/mail/test` | Admin, rate limited |
| POST | `/api/enquiries` | Public, rate limited |
| GET | `/api/enquiries` | Admin |
| GET | `/api/enquiries/:id` | Admin |
| PUT | `/api/enquiries/:id` | Admin |
| POST | `/api/analytics/track` | Public, rate limited |
| GET | `/api/analytics/dashboard` | Admin |
| GET | `/api/health` | Public |

## Security notes

- The admin session is a JWT in an httpOnly cookie. Page scripts cannot read it, and
  nothing sensitive is kept in browser storage.
- Writes made with the cookie must carry an `X-Requested-With` header, which a forged
  cross-site form cannot add. The Angular interceptor adds it automatically.
- Passwords are hashed with bcrypt. Sign-in gives the same answer and takes the same
  time whether or not the email exists.
- All input is validated on the server. Unknown fields are rejected on writes.
- Errors shown to people are written for people. Stack traces and database messages
  stay in the server log.
- Analytics store no IP address, user agent or personal detail.

## Tests

```bash
cd backend
npm test
```

The tests use a throwaway database and a random password. They need no configuration
and touch no real data.

## Placeholder content

Nothing on the site claims to be real company information. Sample properties are
labelled and localities are generic. The founder and partner sections stay hidden
until real details are added in the admin portal. No statistics, awards or
partnerships are stated.

## Deployment

Full instructions arrive with the deployment phase. In outline:

1. Host the API and the website on the same site, for example `example.com` and
   `api.example.com`, so the session cookie works with `COOKIE_SAMESITE=lax`.
2. Set `NODE_ENV=production`, `MONGODB_URI`, a fresh `JWT_SECRET`, `FRONTEND_URL`,
   `PUBLIC_API_URL` and the Cloudinary values on the API.
3. Set the production API address in `frontend/src/environments/environment.ts`. It
   must be a full address, because the website also calls the API while rendering on
   the server.
4. Build the website with `npm run build` and run the server bundle it produces.

## WhatsApp

Set `WHATSAPP_NUMBER` in `backend/.env`, digits only with the country code, for
example `919876543210`, and restart the API. The buttons open WhatsApp with a message
already written, including the property name and link on property pages. Until a
number is set, the WhatsApp buttons are hidden and visitors use the enquiry form
instead.

Every WhatsApp link is built by `core/services/whatsapp.service.ts`.

## Analytics

The public site records page views and property views with the API. Only the event
type, the page path and the property are sent. No cookie is set, the session
identifier is random and lasts for the browser tab, and visitors who have turned on
"Do Not Track" or Global Privacy Control are not counted.

## Roadmap

1. Privacy policy and terms pages, once wording is supplied
2. Accessibility and responsive review across all pages
3. Deployment guide and production hardening
