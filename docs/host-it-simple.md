# Hosting Elitia BI — the simple version (Windows, no experience assumed)

You will do this once. Total time ~25 minutes. Two things get set up:
your **database** (Supabase — already created, we just fill it) and the
**website** (Vercel — free hosting that runs the app and gives you a URL).

---

## Step 0 — Install Node.js (one time, 5 min)
1. Go to https://nodejs.org and click the big green **LTS** button. Run the installer, click Next until done (defaults are fine).
2. To check it worked: press the Windows key, type `powershell`, open **Windows PowerShell**, type `node -v` and press Enter. You should see something like `v22.x.x`.

## Step 1 — Open a terminal INSIDE the project folder
1. Open File Explorer and go to the folder: `Documents → Claude → Projects → Elitia Tech AI powered Business intelligent platform`
2. Click in the address bar at the top, type `powershell`, press Enter. A blue/black window opens already pointed at the right folder.

## Step 2 — Install the project (one time, ~3 min)
Copy-paste these two lines into that window, pressing Enter after each:
```powershell
corepack enable
pnpm install
```
(If `corepack enable` complains about permissions, close PowerShell, search "PowerShell" in the Start menu, right-click → **Run as administrator**, repeat both lines, then go back to a normal window for the rest.)

## Step 3 — Fill your database (~2 min)
```powershell
pnpm db:push
```
You'll see tables loading row counts, ending with "Supabase is seeded."

**If it fails with a connection/timeout error:** your internet can't reach Supabase's direct address. Fix: go to https://supabase.com/dashboard → your project → the **Connect** button (top) → copy the **Session pooler** URI (it looks like `postgresql://postgres.onjza...@aws-0-...pooler.supabase.com:5432/postgres`). Open the file `.env.local` in the project folder with Notepad, replace the `DATABASE_URL=` line's value with that URI (put your password `6naZ...` where it says `[YOUR-PASSWORD]`), save, run `pnpm db:push` again.

## Step 4 — Put the website online (~5 min)
Still in the same window:
```powershell
npx vercel login
```
It asks how to log in — choose **Continue with Email** (or GitHub if you have it), follow the link it opens, confirm. Then:
```powershell
npx vercel --prod
```
Answer the questions it asks:
- "Set up and deploy?" → **Y**
- "Which scope?" → press Enter (your own account)
- "Link to existing project?" → **N**
- "Project name?" → press Enter (accepts `elitia-bi`-style default) 
- Every other question → press Enter for the default

It uploads and builds for a couple of minutes, then prints a URL like `https://elitia-bi-xxxx.vercel.app`. **That's your app — but it needs its settings first (next step), so don't panic if it errors right now.**

## Step 5 — Give the website its settings (~5 min)
1. Go to https://vercel.com/dashboard → click your project → **Settings** → **Environment Variables**.
2. Open the file `.env.vercel` in your project folder with Notepad (I created it for you — it's the production settings, already correct).
3. Copy ALL of it. Back in Vercel, click into the key field and **paste** — Vercel fills all rows at once. Make sure environment "Production" is ticked. Click **Save**.
4. Go to the **Deployments** tab → click the ⋯ menu on the top deployment → **Redeploy** → Redeploy.

## Step 6 — Open your URL and do the dry run
Visit the URL Vercel gave you → the Elitia login appears → pick **Executive Director** → follow the 10-minute click-through in `docs/deploy.md` section D. Ask AI is fully live here (the website can reach OpenRouter even though my sandbox couldn't).

---

### If anything goes wrong
Copy the exact error text from the window and paste it to me in chat — I'll tell you the one thing to change. Nothing in these steps can damage anything; the worst case is re-running a command.
