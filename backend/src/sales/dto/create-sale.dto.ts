import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSaleDto {
  @ApiProperty({
    description: 'The ID of the product being sold',
    example: 1,
  })
  @IsNumber()
  @IsInt()
  @IsNotEmpty({ message: 'Product is required' })
  productId: number;

  @ApiProperty({
    description: 'The quantity of the product being sold',
    example: 2,
  })
  @IsNumber()
  @IsInt()
  @IsNotEmpty({ message: 'Quantity is required' })
  @Min(1, { message: 'Quantity must be at least 1' })
  quantity: number;

  @ApiProperty({
    required: false,
    description: 'Payment method from business settings',
  })
  @IsOptional()
  @IsString()
  paymentMethod?: string;
}
