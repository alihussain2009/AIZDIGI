import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AdvisorModule } from './advisor/advisor.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { BillingModule } from './billing/billing.module';
import { BusinessesModule } from './businesses/businesses.module';
import { RequestContextMiddleware } from './common/request-context.middleware';
import { FreelancersModule } from './freelancers/freelancers.module';
import { HealthModule } from './health/health.module';
import { HiringModule } from './hiring/hiring.module';
import { MailModule } from './mail/mail.module';
import { MasterPlanModule } from './master-plan/master-plan.module';
import { MessagingModule } from './messaging/messaging.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProjectsModule } from './projects/projects.module';
import { ServicesModule } from './services/services.module';
import { StorageModule } from './storage/storage.module';
import { SupportModule } from './support/support.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaModule,
    AuditModule,
    MailModule,
    NotificationsModule,
    StorageModule,
    HealthModule,
    AuthModule,
    BusinessesModule,
    FreelancersModule,
    AdminModule,
    HiringModule,
    ProjectsModule,
    MessagingModule,
    ServicesModule,
    BillingModule,
    SupportModule,
    MasterPlanModule,
    AdvisorModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
