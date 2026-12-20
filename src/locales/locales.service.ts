import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Locale } from './locale.entity';

@Injectable()
export class LocalesService {
  constructor(
    @InjectRepository(Locale)
    private readonly localeRepository: Repository<Locale>,
  ) {}

  findAll(): Promise<Locale[]> {
    return this.localeRepository.find({ order: { code: 'ASC' } });
  }

  async getDefault(): Promise<Locale> {
    const locale =
      (await this.localeRepository.findOne({ where: { isDefault: true } })) ??
      (await this.localeRepository.findOne({ where: { code: 'en' } }));
    if (!locale) {
      throw new NotFoundException('No locale configured');
    }
    return locale;
  }

  async assertExists(code: string): Promise<void> {
    const locale = await this.localeRepository.findOne({ where: { code } });
    if (!locale) {
      throw new NotFoundException(`Locale "${code}" not found`);
    }
  }

  async create(input: { code: string; name: string; isDefault?: boolean }) {
    const existing = await this.localeRepository.findOne({
      where: { code: input.code },
    });
    if (existing) {
      throw new ConflictException(`Locale "${input.code}" already exists`);
    }
    if (input.isDefault) {
      await this.localeRepository.update({}, { isDefault: false });
    }
    return this.localeRepository.save(this.localeRepository.create(input));
  }

  async update(
    code: string,
    input: { name?: string; isDefault?: boolean },
  ): Promise<Locale> {
    const locale = await this.localeRepository.findOne({ where: { code } });
    if (!locale) throw new NotFoundException(`Locale "${code}" not found`);
    if (input.isDefault) {
      await this.localeRepository.update({}, { isDefault: false });
      locale.isDefault = true;
    }
    if (input.name !== undefined) locale.name = input.name;
    return this.localeRepository.save(locale);
  }

  async remove(code: string): Promise<void> {
    const locale = await this.localeRepository.findOne({ where: { code } });
    if (!locale) throw new NotFoundException(`Locale "${code}" not found`);
    if (locale.isDefault) {
      throw new ConflictException('Cannot delete the default locale');
    }
    await this.localeRepository.remove(locale);
  }
}
