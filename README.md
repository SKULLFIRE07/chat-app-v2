# Real-time Chat App

Production-ready real-time chat built with Next.js, Convex, Clerk, and Tailwind CSS.

## Features

- **Authentication** – Clerk sign up / login / logout, user profiles stored in Convex
- **User List & Search** – Sidebar with all users, live search filter
- **Real-time Messaging** – Convex subscriptions for live updates
- **Smart Timestamps** – Today (time), this year (date + time), older (date + year + time)
- **Empty States** – No conversations, no messages, no search results
- **Responsive Layout** – Desktop sidebar + chat; mobile list → full-screen chat with back button
- **Online/Offline Status** – Green dot when user is active
- **Typing Indicator** – "User is typing..." with 2s auto-stop
- **Unread Badge** – Per conversation, cleared when opened
- **Smart Auto Scroll** – Auto scroll on new message; "New messages" button when scrolled up

## Tech Stack

- **Next.js 16** (App Router)
- **TypeScript**
- **Convex** (database + realtime)
- **Clerk** (authentication)
- **Tailwind CSS + shadcn/ui**

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Clerk

1. Create an account at [clerk.com](https://clerk.com)
2. Create an application and copy API keys
3. In Clerk Dashboard → JWT Templates → create **Convex** template (name must be `convex`)
4. Copy the **Issuer URL** (Clerk Frontend API URL)

### 3. Configure Convex

1. Create an account at [convex.dev](https://convex.dev)
2. Run:

```bash
npx convex dev
```

3. Follow prompts to create/link a Convex project
4. In Convex Dashboard → Settings → Environment Variables, add:
   - `CLERK_JWT_ISSUER_DOMAIN` = your Clerk Issuer URL

### 4. Environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CONVEX_URL=https://xxx.convex.cloud
```

### 5. Run the app

```bash
# Start Convex dev server (generates types, syncs schema)
npx convex dev

# In another terminal, start Next.js
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up, then open another browser/incognito to test 1:1 chat.

> **Note:** Run `npx convex dev` first to generate Convex types. The build uses stub types if you haven't run it yet; real types are generated when you connect to a Convex project.

## Deploy to Vercel

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions to deploy on Vercel with Convex and Clerk.

## Project Structure

```
chat-app/
├── convex/
│   ├── schema.ts           # Convex schema
│   ├── auth.config.ts      # Clerk auth config
│   ├── users.ts
│   ├── conversations.ts
│   ├── messages.ts
│   ├── presence.ts
│   ├── typing.ts
│   └── conversationParticipants.ts
├── src/
│   ├── app/
│   │   ├── chat/           # Main chat UI
│   │   ├── sign-in/
│   │   ├── sign-up/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── chat/           # Chat components
│   │   ├── providers/
│   │   └── ui/             # shadcn components
│   ├── lib/
│   └── middleware.ts
└── README.md
```

## Optional Enhancements

- Soft delete messages (schema supports it)
- Emoji reactions
- Group chat
- Loading skeletons
- Error handling with retry
