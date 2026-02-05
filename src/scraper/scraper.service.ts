import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { PrismaService } from '../prisma/prisma.service';

export interface Job {
    title: string;
    company: string;
    url: string;
}

@Injectable()
export class ScraperService {
    private readonly logger = new Logger(ScraperService.name);
    private readonly TARGET_URL = 'https://withb.co.jp/';

    constructor(private readonly prisma: PrismaService) { }

    @Cron(CronExpression.EVERY_HOUR)
    async handleCron() {
        this.logger.log('Starting scheduled job scraping cycle...');

        try {
            const jobs = await this.scrapeJobList();
            const newJobs = await this.syncJobsWithDatabase(jobs);

            if (newJobs.length > 0) {
                await this.notifyViaDiscord(newJobs);
                this.logger.log(`Successfully processed ${newJobs.length} new job postings.`);
            } else {
                this.logger.log('No new job postings found.');
            }
        } catch (error) {
            this.logger.error('Failed to complete scraping cycle', error.stack);
        }
    }

    private async scrapeJobList(): Promise<Job[]> {
        const { data } = await axios.get(this.TARGET_URL, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
        });

        const $ = cheerio.load(data);
        const jobs: Job[] = [];

        $('a').each((_, element) => {
            const text = $(element).text();
            const link = $(element).attr('href');

            if (link && text.includes('給与')) {
                const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

                let title = lines[0] || 'Unknown Title';
                const company = lines.find(l => l.includes('株式会社') || l.includes('有限会社')) || 'withB';

                if (title.length < 5 && lines.length > 1) title = lines[1];

                const fullUrl = link.startsWith('http') ? link : `${this.TARGET_URL}${link.startsWith('/') ? link.slice(1) : link}`;

                if (!jobs.find(j => j.url === fullUrl)) {
                    jobs.push({ title: title.substring(0, 100), company, url: fullUrl });
                }
            }
        });

        return jobs;
    }

    private async syncJobsWithDatabase(jobs: Job[]): Promise<Job[]> {
        const newJobs: Job[] = [];

        for (const job of jobs) {
            const existingJob = await this.prisma.jobPost.findUnique({
                where: { url: job.url },
            });

            if (!existingJob) {
                await this.prisma.jobPost.create({ data: job });
                newJobs.push(job);
            }
        }

        return newJobs;
    }

    private async notifyViaDiscord(newJobs: Job[]) {
        const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
        if (!webhookUrl) return;

        const embeds = newJobs.slice(0, 10).map(job => ({
            title: job.title,
            description: `**Company:** ${job.company}`,
            url: job.url,
            color: 5814783,
        }));

        await axios.post(webhookUrl, {
            content: `🔔 **Found ${newJobs.length} new job postings on withB**`,
            embeds: embeds,
        });
    }
}