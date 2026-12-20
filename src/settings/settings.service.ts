import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from './setting.entity';

const DEFAULTS: Record<string, unknown> = {
  siteName: 'CMS Service',
  allowPublicRegistration: false,
  defaultLocale: 'en',
};

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
  ) {}

  async getAll(): Promise<Record<string, unknown>> {
    const rows = await this.settingRepository.find();
    const values = { ...DEFAULTS };
    for (const row of rows) {
      values[row.key] = row.value;
    }
    return values;
  }

  async get<T>(key: string, fallback: T): Promise<T> {
    const row = await this.settingRepository.findOne({ where: { key } });
    return (row?.value as T) ?? fallback;
  }

  async setMany(
    values: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    for (const [key, value] of Object.entries(values)) {
      const existing = await this.settingRepository.findOne({ where: { key } });
      if (existing) {
        existing.value = value;
        await this.settingRepository.save(existing);
      } else {
        await this.settingRepository.save(
          this.settingRepository.create({ key, value }),
        );
      }
    }
    return this.getAll();
  }
}
