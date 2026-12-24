import { IsString, IsEmail, IsIn, IsOptional, MinLength, IsNotEmpty } from 'class-validator';

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    @MinLength(8, { message: 'Username must be at least 8 characters' })
    username?: string;

    @IsOptional()
    @IsString()
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    password?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    @IsIn(['Owner', 'Manager', 'Cashier', 'Auditor'])
    role?: 'Owner' | 'Manager' | 'Cashier' | 'Auditor';
}
