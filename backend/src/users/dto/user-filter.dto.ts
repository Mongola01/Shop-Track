import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn } from 'class-validator';

export class UserFilterDto {
  @ApiPropertyOptional({ description: 'Search by name, username or email' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by role', enum: ['Owner', 'Manager', 'Cashier', 'Auditor'] })
  @IsOptional()
  @IsString()
role?: 'Owner' | 'Manager' | 'Cashier' | 'Auditor';
}
