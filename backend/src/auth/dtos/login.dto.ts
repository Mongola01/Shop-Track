import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class loginDto {

    //USERNAME
    @ApiProperty({ example: 'administrator_user', description: 'The unique username or email of the account' })
    @IsString()
    @IsNotEmpty({ message: 'Username or email is required' })
    @MinLength(3, { message: 'Username or email is too short' })
    username: string;

    //PASSWORD
    @ApiProperty({ example: 'strong_password_123', description: 'The password for the account' })
    @IsString()
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(6, { message: 'Password must be at least 6 characters' })
    password: string;
}