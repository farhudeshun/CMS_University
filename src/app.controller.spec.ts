import { Test } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get(AppController);
  });

  describe('getInfo', () => {
    it('returns service info', () => {
      expect(appController.getInfo()).toEqual({
        name: 'cms-service',
        docs: '/api/docs',
        health: '/v1/health',
      });
    });
  });
});
