# Backend and admin panel

The admin panel is at `/admin`. Data lives in your own Supabase project.

| File | What it does |
| --- | --- |
| `schema.sql` | Tables, access rules and the file store |
| `supabase.ts` | Small client for the Supabase API |
| `auth.functions.ts` | Server code: sign-in by emailed code, user management |
| `content.ts` | Loads editable Insights and Our Work content into the website |

The screens are in `src/admin/` and `src/routes/admin.tsx`. Visits are recorded by `src/routes/api.track.ts`.

Until the settings below are added, the website behaves as before and `/admin` says it is not connected.

## One-time setup

### 1. Supabase project
1. Create a project at supabase.com (region: Mumbai).
2. **SQL Editor**: paste all of `schema.sql` and press **Run**. Run it once only.
3. **Authentication > Users > Add user > Create new user**: your admin email, any long random password, **Auto Confirm User** ticked.
4. Back in **SQL Editor**, put that email in and run:

```sql
insert into public.profiles (id, username, email, role, is_admin)
select id, 'my3 digital', email, 'Admin', true from auth.users where email = 'YOUR-ADMIN-EMAIL';
```

### 2. Sign-in codes by email (GoDaddy mailbox)
1. **Authentication > Emails > SMTP Settings**: enable custom SMTP.
   - Host `smtpout.secureserver.net`, port `465`
   - Username: the full mailbox address. Password: that mailbox's password
   - Sender: the same address, name `My3 Digital`
2. **Authentication > Emails > Templates > Magic Link**: the message must show the code:

```html
<p>Your My3 Digital sign-in code is <b>{{ .Token }}</b></p>
```

3. **Authentication > Sign In / Providers**: turn off **Allow new users to sign up**. Admins add users from the panel.

### 3. Keys
Find them in **Project Settings > API keys** and **Data API**.

| Name | Value | Secret? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project URL | No |
| `VITE_SUPABASE_ANON_KEY` | publishable (anon) key | No |
| `SUPABASE_SERVICE_ROLE_KEY` | secret (service_role) key | **Yes.** Never commit or share it |

**Cloudflare** (Worker `my3-digital-main` > Settings):
- **Build > Variables and secrets**: add the two `VITE_` values.
- **Variables and Secrets** (runtime): add `SUPABASE_SERVICE_ROLE_KEY` as type **Secret**.
- Then deploy again.

**On your computer:** put all three in a file named `.env.local` in the project folder (Git ignores it), then `npm run dev`.

### 4. Visitor locations
In the Cloudflare domain: **Rules > Settings > Managed Transforms**, turn on **Add visitor location headers**.

## First sign-in
Open `/admin`, type `my3 digital`, press **Next** and enter the emailed code. In **Insights > Content** and **Our Work**, press **Import current website content** once.

## Good to know
- Uploads are limited to 50 MB per file.
- The 3D intro animation on Our Work still uses its built-in projects; new projects appear everywhere else.
- Visitor statistics use a random ID stored in the browser, with no names or IP addresses. Mention this in the privacy policy.
