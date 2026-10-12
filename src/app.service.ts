import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'cms-service',
      docs: '/api/docs',
      health: '/v1/health',
    };
  }
}
