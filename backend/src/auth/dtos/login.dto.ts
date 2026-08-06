import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class loginDto {

    //USERNAME
    @ApiProperty({ example: 'administrator_user', description: 'The unique username or email of the account' })
    @IsString()
    @IsNotEmpty({ message: 'Enter a username or email' })
    @MinLength(3, { message: 'Username must be at least 3 characters long' })
    username: string;

    //PASSWORD
    @ApiProperty({ example: 'strong_password_123', description: 'The password for the account' })
    @IsString()
    @IsNotEmpty({ message: 'Enter a password' })
    @MinLength(6, { message: 'Password must be at least 6 characters long' })
    password: string;
}