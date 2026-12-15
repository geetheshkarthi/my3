# Backend and admin panel

The admin panel is at `/admin`. Data lives in your own Supabase project.

| File | What it does |
| --- | --- |
| `schema.sql` | Tables, access rules and the file store |
| `update-analytics.sql` | Scroll depth, devices and the detailed statistics |
| `supabase.ts` | Small client for the Supabase API |
| `auth.functions.ts` | Server code: user management |
| `content.ts` | Loads editable Insights and Our Work content into the website |

The screens are in `src/admin/` and `src/routes/admin.tsx`. Visits are recorded by `src/routes/api.track.ts`.

Until the settings below are added, the website behaves as before and `/admin` says it is not connected.

## One-time setup

### 1. Supabase project
1. Create a project at supabase.com (region: Mumbai).
2. **SQL Editor**: paste all of `schema.sql` and press **Run**. Run it once only. Then run `update-analytics.sql` the same way.
3. **Authentication > Users > Add user > Create new user**: your Google (Gmail) address, any long random password, **Auto Confirm User** ticked.
4. Back in **SQL Editor**, put that address in and run:

```sql
insert into public.profiles (id, username, email, role, is_admin)
select id, 'my3 digital', email, 'Admin', true from auth.users where email = 'YOUR-ADMIN-EMAIL';
```

### 2. Sign in with Google
**In Google** ([console.cloud.google.com](https://console.cloud.google.com)):
1. Create a project named `My3 Digital`.
2. Open **Google Auth Platform** and complete **Get started**: app name, your support email, audience **External**, contact email.
3. **Audience > Publish app**.
4. **Clients > Create client > Web application**. Under **Authorised redirect URIs** add `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`. Press **Create** and copy the client ID and client secret.

**In Supabase:**
1. **Authentication > Sign In / Providers > Google**: enable it, paste the client ID and secret, save.
2. On the same page, turn off **Allow new users to sign up**.
3. **Authentication > URL Configuration**: set **Site URL** to `https://my3digital.com`, and add these **Redirect URLs**:
   - `https://my3digital.com/admin`
   - `https://www.my3digital.com/admin`
   - `http://localhost:*/**` (for your computer)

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
Open `/admin`, press **Sign in with Google** and choose your admin account. In **Insights > Content** and **Our Work**, press **Import current website content** once.

## Good to know
- Uploads are limited to 50 MB per file.
- The 3D intro animation on Our Work still uses its built-in projects; new projects appear everywhere else.
- Visitor statistics use a random ID stored in the browser, with no names or IP addresses. Mention this in the privacy policy.
- To let someone in, add their Google account address under **User management**. To change it, delete them and add them again.
