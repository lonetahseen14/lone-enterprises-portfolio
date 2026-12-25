# LONE ENTERPRISES Owner App Setup

The private owner workspace is available at `/owner`. It uses the same Supabase project and the existing owner login.

## Supabase database

1. Open the Supabase project used by the live website.
2. Go to **SQL Editor** and create a new query.
3. Run each SQL file in `supabase/migrations` in filename order. This includes `20261225010000_enable_owner_project_updates.sql` so project edits can be saved by the owner.
4. Confirm the site environment variable `NEXT_PUBLIC_ADMIN_UID` is the owner user's Supabase Auth UUID. The migration's owner-only policies are currently set to `1d4b9951-aeac-4bc5-a048-5445ddc52132`, matching the existing admin policies.

The migration creates owner-only client, finance, document, reminder and activity data; project tracking fields; the private `owner-documents` Storage bucket; and an inquiry inbox. Public visitors can submit a contact inquiry, but only the owner can read it.

## Owner-only account access

- Keep public user sign-up disabled in **Authentication → Settings**. The app has no registration page.
- Keep the owner's UUID in `NEXT_PUBLIC_ADMIN_UID` on the website deployment.
- In **Authentication → URL Configuration**, allow the password reset URLs for the live site and local development, ending in `/admin/reset-password` (for example, `https://your-domain/admin/reset-password` and `http://localhost:3000/admin/reset-password`).
- Use `/admin/login` to sign in, then choose **Open Owner App** or go to `/owner`.

## Notes

- Project status starts as **Pending** until changed in the owner workspace.
- Financial amounts are shown in Indian rupees (INR).
- Inquiries and reminders appear inside the app; this version does not send push notifications.
- Client and project documents are private and can be opened from the signed-in workspace only.
