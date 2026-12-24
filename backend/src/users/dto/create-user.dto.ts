import { IsString, IsEmail, IsIn, MinLength, IsNotEmpty } from 'class-validator';

export class CreateUserDto {

    

    @IsString()
    @IsNotEmpty({ message: 'Full name is required' })
    name!: string;

    @IsString()
    @IsNotEmpty({ message: 'Username is required' })
    @MinLength(8, { message: 'Username must be at least 8 characters' })
    username!: string;

    @IsString()
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    password!: string;

    @IsEmail()
    @IsNotEmpty({ message: 'A valid email address is required' })
    email!: string;

    @IsString()
   @IsIn(['Owner', 'Manager', 'Cashier', 'Auditor'])
    role!: 'Owner' | 'Manager' | 'Cashier' | 'Auditor';
}