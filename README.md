# withB Job Notifier 🚀

NestJS-based automated job scraper for **withB**.

## Features
- Hourly scraping using `@nestjs/schedule`
- Duplicate filtering with Prisma & SQLite
- Real-time Discord notifications

## Setup
1. `npm install`
2. Create `.env` with `DATABASE_URL` and `DISCORD_WEBHOOK_URL`
3. `npx prisma db push`
4. `npm run start:dev`