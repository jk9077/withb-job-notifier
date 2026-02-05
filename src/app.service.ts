import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
    getHealthCheck(): string {
        return `withB Notifier Service is running (Timestamp: ${new Date().toISOString()})`;
    }
}