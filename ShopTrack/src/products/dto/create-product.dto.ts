import { IsNotEmpty, IsOptional, IsNumber, IsString, IsInt } from 'class-validator';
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
    @IsInt()
    @IsNotEmpty()
    price: number;

    @ApiPropertyOptional({ description: 'The category of the product', example: 'Electronics' })
    @IsString()
    @IsOptional()
    category?: string;

    @ApiProperty({ description: 'The initial stock quantity', example: 100 })
    @IsNumber()
    @IsNotEmpty()
    quantity: number;

    @ApiPropertyOptional({ description: 'The unit cost of the product', example: 15.00 })
    @IsNumber()
    @IsOptional()
    unitCost?: number;
}