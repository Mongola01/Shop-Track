import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from './email.service';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

jest.mock('resend');
jest.mock('opossum', () => ({
  CircuitBreaker: jest.fn().mockImplementation(() => ({
    fire: jest.fn(),
    on: jest.fn(),
    close: jest.fn(),
    open: jest.fn(),
    status: jest.fn(),
  })),
}));

describe('EmailService', () => {
  let service: EmailService;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    configService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'RESEND_API_KEY') return 're_test_key';
        if (key === 'EMAIL_FROM') return 'ShopTrack <noreply@test.com>';
        return undefined;
      }),
    };

    (Resend as jest.Mock).mockImplementation(() => ({
      emails: {
        send: jest.fn().mockResolvedValue({ id: 'msg-1' }),
      },
    }));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
