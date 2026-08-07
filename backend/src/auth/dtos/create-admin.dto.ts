import { IsString, IsEmail, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class createAdminDto {

    //NAME
    @ApiProperty({ example: 'John Doe', description: 'The full name of the administrator' })
    @IsString()
    @IsNotEmpty({ message: 'Name is required' })
    name: string;

    //USERNAME
    @ApiProperty({ example: 'administrator_user_new', description: 'The unique username of the account' })
    @IsString()
    @IsNotEmpty({ message: 'Username is required' })
    @MinLength(8, { message: 'Username must be at least 8 characters' })
    username: string;

    //EMAIL
    @ApiProperty({ example: 'admin@example.com', description: 'The email address of the administrator' })
    @IsEmail()
    @IsNotEmpty({ message: 'Email is required' })
    email: string;

    //PASSWORD
    @ApiProperty({ example: 'strong_password_123', description: 'The password for the account' })
    @IsString()
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    password: string;
}