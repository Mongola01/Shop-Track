import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateBusinessSettingsDto } from './dto/update-business-settings.dto';

const SETTINGS_ID = 1;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    const settings = await this.prisma.businessSettings.findUnique({
      where: { id: SETTINGS_ID },
    });

    if (!settings) {
      throw new NotFoundException(
        'Business settings are missing; apply the Prisma migrations.',
      );
    }

    return settings;
  }

  getBusinessDayRange(date: Date, timeZone: string) {
    const dateParts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(date)
      .reduce<Record<string, string>>((parts, part) => {
        parts[part.type] = part.value;
        return parts;
      }, {});

    const year = Number(dateParts.year);
    const month = Number(dateParts.month);
    const day = Number(dateParts.day);
    const start = this.localMidnightAsUtc(year, month, day, timeZone);
    const nextStart = this.localMidnightAsUtc(year, month, day + 1, timeZone);

    return { start, end: new Date(nextStart.getTime() - 1) };
  }

  async updateSettings(
    actorUserId: number,
    ipAddress: string | undefined,
    dto: UpdateBusinessSettingsDto,
  ) {
    this.validateSettings(dto);

    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.businessSettings.findUnique({
        where: { id: SETTINGS_ID },
      });

      if (!current) {
        throw new NotFoundException(
          'Business settings are missing; apply the Prisma migrations.',
        );
      }

      const changes = Object.entries(dto)
        .filter(([key, value]) => {
          const previous = current[key as keyof typeof current];
          return JSON.stringify(previous) !== JSON.stringify(value);
        })
        .map(([setting, value]) => ({
          setting,
          previous: JSON.stringify(current[setting as keyof typeof current]),
          updated: JSON.stringify(value),
        }));

      if (changes.length === 0) {
        return current;
      }

      const data: Prisma.BusinessSettingsUpdateInput = { ...dto };
      if (dto.discountLimitsByRole) {
        data.discountLimitsByRole =
          dto.discountLimitsByRole as Prisma.InputJsonValue;
      }

      const updated = await transaction.businessSettings.update({
        where: { id: SETTINGS_ID },
        data,
      });

      await transaction.auditLog.create({
        data: {
          actorUserId,
          action: 'SETTINGS_UPDATED',
          entityType: 'BusinessSettings',
          entityId: String(SETTINGS_ID),
          ipAddress,
          summary: { changes },
        },
      });

      return updated;
    });
  }

  private validateSettings(dto: UpdateBusinessSettingsDto): void {
    for (const [field, value] of Object.entries(dto)) {
      if (value === null) {
        throw new BadRequestException(`${field} cannot be null`);
      }
    }

    if (
      dto.defaultTaxRate !== undefined &&
      (!Number.isFinite(dto.defaultTaxRate) ||
        dto.defaultTaxRate < 0 ||
        dto.defaultTaxRate > 100)
    ) {
      throw new BadRequestException('defaultTaxRate must be between 0 and 100');
    }

    if (
      dto.defaultReorderLevel !== undefined &&
      (!Number.isInteger(dto.defaultReorderLevel) ||
        dto.defaultReorderLevel < 0)
    ) {
      throw new BadRequestException(
        'defaultReorderLevel must be a non-negative integer',
      );
    }

    if (
      dto.decimalPlaces !== undefined &&
      (!Number.isInteger(dto.decimalPlaces) ||
        dto.decimalPlaces < 0 ||
        dto.decimalPlaces > 4)
    ) {
      throw new BadRequestException(
        'decimalPlaces must be an integer from 0 to 4',
      );
    }

    if (
      dto.currencyCode !== undefined &&
      !/^[A-Z]{3}$/.test(dto.currencyCode)
    ) {
      throw new BadRequestException('currencyCode must be a three-letter code');
    }

    for (const [field, value] of [
      ['returnWindowDays', dto.returnWindowDays],
      ['cancellationWindowDays', dto.cancellationWindowDays],
    ] as const) {
      if (value !== undefined && (!Number.isInteger(value) || value < 0)) {
        throw new BadRequestException(
          `${field} must be a non-negative integer`,
        );
      }
    }

    if (dto.timeZone !== undefined) {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: dto.timeZone });
      } catch {
        throw new BadRequestException(
          'timeZone must be a valid IANA time zone',
        );
      }
    }

    if (dto.acceptedPaymentMethods) {
      const methods = dto.acceptedPaymentMethods.map((method) => method.trim());
      if (
        methods.length === 0 ||
        methods.some(
          (method, index) =>
            method.length === 0 ||
            method !== dto.acceptedPaymentMethods?.[index],
        ) ||
        new Set(methods).size !== methods.length
      ) {
        throw new BadRequestException(
          'acceptedPaymentMethods must contain unique, non-empty values',
        );
      }
    }

    if (dto.discountLimitsByRole) {
      for (const [role, limit] of Object.entries(dto.discountLimitsByRole)) {
        if (
          !role.trim() ||
          !Number.isFinite(limit) ||
          limit < 0 ||
          limit > 100
        ) {
          throw new BadRequestException(
            'discountLimitsByRole must map role names to percentages from 0 to 100',
          );
        }
      }
    }

    if (dto.businessName !== undefined && !dto.businessName.trim()) {
      throw new BadRequestException('businessName must not be empty');
    }
  }

  private localMidnightAsUtc(
    year: number,
    month: number,
    day: number,
    timeZone: string,
  ): Date {
    const nominalUtc = Date.UTC(year, month - 1, day);
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const localParts = formatter
      .formatToParts(new Date(nominalUtc))
      .reduce<Record<string, number>>((parts, part) => {
        if (part.type !== 'literal') {
          parts[part.type] = Number(part.value);
        }
        return parts;
      }, {});
    const localAsUtc = Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day,
      localParts.hour,
      localParts.minute,
      localParts.second,
    );

    return new Date(nominalUtc - (localAsUtc - nominalUtc));
  }
}
