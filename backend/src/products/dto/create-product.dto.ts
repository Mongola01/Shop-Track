import { IsNotEmpty, IsOptional, IsNumber, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
    @ApiProperty({ description: 'The name of the product', example: 'Widget' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ description: 'A short description of the product', example: 'A high-quality mechanical widget' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'The price of the product', example: 19.99 })
    @IsNumber()
    @Min(0)
    @IsNotEmpty()
    @Type(() => Number)
    price: number;

    @ApiPropertyOptional({ description: 'The category of the product', example: 'Electronics' })
    @IsString()
    @IsOptional()
    category?: string;

    @ApiProperty({ description: 'The initial stock quantity', example: 100 })
    @IsInt()
    @Min(0)
    @IsNotEmpty()
    @Type(() => Number)
    quantity: number;

    @ApiPropertyOptional({ description: 'The unit cost of the product', example: 15.00 })
    @IsNumber()
    @Min(0)
    @IsOptional()
    @Type(() => Number)
    unitCost?: number;
}