import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { CrawlerService } from './crawler/crawler.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const mockCrawlerService = {
      crawlNewJobs: jest.fn().mockResolvedValue([]),
      crawlAndSaveNewJobs: jest.fn().mockResolvedValue({ saved: 0, total: 0 }),
    };
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: CrawlerService, useValue: mockCrawlerService }],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return API info', () => {
      const result = appController.getHello();
      expect(result).toHaveProperty('message', 'withB 알림봇');
      expect(result).toHaveProperty('endpoints');
    });
  });
});
