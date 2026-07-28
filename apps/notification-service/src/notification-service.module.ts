import { Module } from '@nestjs/common';
import { NotificationsServiceController } from './notification-service.controller';
import { NotificationsServiceService } from './notification-service.service';
import { EmailService } from './email.service';
import { HealthModule } from '@app/common';

@Module({
  imports: [HealthModule],
  controllers: [NotificationsServiceController],
  providers: [NotificationsServiceService, EmailService],
})
export class NotificationServiceModule {}
