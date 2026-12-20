import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'cms-service',
      version: '1.0.0',
      docs: '/api/docs',
      health: '/v1/health',
      delivery: '/v1/delivery',
    };
  }
}
