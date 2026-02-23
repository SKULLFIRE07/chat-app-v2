# Deploy to Vercel

Follow these steps to deploy the chat app to Vercel with Convex and Clerk.

## Prerequisites

- [Vercel](https://vercel.com) account
- [Convex](https://convex.dev) project (already set up)
- [Clerk](https://clerk.com) application

---

## Step 1: Deploy Convex to Production

1. **Set `CLERK_JWT_ISSUER_DOMAIN` in Convex (Production)**

   - Go to [Convex Dashboard](https://dashboard.convex.dev)
   - Select your project → **Settings** → **Environment Variables**
   - Switch to **Production** environment
   - Add variable: `CLERK_JWT_ISSUER_DOMAIN` = your Clerk Issuer URL  
     (from Clerk Dashboard → JWT Templates → "convex" template → Issuer)

2. **Deploy Convex**

   ```bash
   npx convex deploy
   ```

   Your **production** Convex URL will be something like:
   `https://zealous-minnow-803.convex.cloud`

---

## Step 2: Configure Clerk for Production

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Open your application → **Configure** → **Paths**
3. Add your Vercel URLs to **Allowed redirect URLs**:
   - `https://your-app.vercel.app`
   - `https://your-app.vercel.app/sign-in`
   - `https://your-app.vercel.app/sign-up`
4. If using a custom domain, add that too.

---

## Step 3: Deploy to Vercel

### Option A: Deploy via GitHub

1. Push your code to GitHub (already done)
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your `chatbot` repository
4. **Root Directory**: If `chat-app` is inside the repo, set **Root Directory** to `chat-app` in project settings
5. Add **Environment Variables** (before deploying):

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | From Clerk Dashboard |
   | `CLERK_SECRET_KEY` | From Clerk Dashboard |
   | `NEXT_PUBLIC_CONVEX_URL` | Your **production** Convex URL (e.g. `https://zealous-minnow-803.convex.cloud`) |

6. Click **Deploy**

### Option B: Deploy via CLI

1. Install Vercel CLI: `npm i -g vercel`
2. In the `chat-app` folder:

   ```bash
   cd chat-app
   vercel
   ```

3. Follow prompts; when asked for env vars, add the three above or set them in the Vercel dashboard after the first deploy.

---

## Step 4: Update Clerk with Vercel URL

After the first deploy, you’ll get a URL like `https://chatbot-xxx.vercel.app`:

1. Go back to Clerk → **Paths** → add this URL (and `/sign-in`, `/sign-up`) to allowed redirects.
2. In Convex, ensure `CLERK_JWT_ISSUER_DOMAIN` is set for production (same as dev if you use the same Clerk app).

---

## Optional: Automatic Convex Deploy on Vercel

To run Convex deploys from Vercel:

1. In Convex Dashboard → **Settings** → **Deploy Keys** → create a deploy key.
2. In Vercel → Project → **Settings** → **Environment Variables**, add:
   - `CONVEX_DEPLOY_KEY` = your deploy key (mark as sensitive)
3. Add a **Build Command** override in Vercel:
   - Build: `npx convex deploy --cmd 'npm run build'`

(Or keep Convex deploys manual: run `npx convex deploy` locally before each deploy.)

---

## Troubleshooting

- **Auth not working**: Ensure `CLERK_JWT_ISSUER_DOMAIN` is set in Convex for the **Production** environment.
- **Convex URL**: Use the **production** Convex URL (`zealous-minnow-803`), not the dev URL.
- **Clerk redirects**: Make sure the exact Vercel URL is in Clerk’s allowed redirect URLs.
