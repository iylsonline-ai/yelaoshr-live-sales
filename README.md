# YelaoShr Live Sales

A one-page, Vercel-ready sales dashboard. A protected cron route signs into the existing CMS, switches centers sequentially, reads the exact Sales value, and saves it to Supabase.

## Setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Copy `.env.example` to `.env.local` and set the CMS, Supabase, and cron values.
3. Run `npm install` and `npm run dev`.
4. Add the same environment variables to Vercel and deploy.

Vercel calls `/api/sync` every five minutes with `Authorization: Bearer <CRON_SECRET>`. A failed center does not stop the loop and does not overwrite its last successful amount.

## Why browser automation

Inspection on 30 June 2026 found a server-rendered PHP dashboard with a session-bound center switcher (`#ic_number_switcher`). Sales is rendered in the Sales tile. The visible counter animates, so the sync reads the precise `data-end` value rather than transient visible text.
