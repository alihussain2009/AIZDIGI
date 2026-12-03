import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CsrfGuard } from '../common/csrf.guard';
import { CurrentUser, Roles, type RequestWithAuth, type SafeUserEntity } from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { BusinessesService } from './businesses.service';
import {
  CreateBusinessMetricDto,
  CreateGrowthActionDto,
  UpsertBusinessDto,
  UpdateGrowthActionStatusDto,
} from './dto/business.dto';

@Controller('businesses')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.BUSINESS)
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Get('me')
  async getMyBusiness(@CurrentUser() user: SafeUserEntity) {
    const business = await this.businessesService.getOrCreateForOwner(user.id);
    return { business };
  }

  @Post('me')
  async saveMyBusiness(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: UpsertBusinessDto,
    @Req() req: RequestWithAuth
  ) {
    const business = await this.businessesService.upsertForOwner(user.id, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { business };
  }

  @Patch('me')
  async updateMyBusiness(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: UpsertBusinessDto,
    @Req() req: RequestWithAuth
  ) {
    const business = await this.businessesService.upsertForOwner(user.id, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { business };
  }

  @Get('me/growth-plan')
  async listGrowthPlan(@CurrentUser() user: SafeUserEntity) {
    const actions = await this.businessesService.listGrowthActions(user.id);
    return { actions };
  }

  @Post('me/growth-plan')
  async createGrowthAction(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateGrowthActionDto,
    @Req() req: RequestWithAuth
  ) {
    const action = await this.businessesService.createGrowthAction(user.id, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { action };
  }

  @Patch('me/growth-plan/:actionId')
  async updateGrowthActionStatus(
    @CurrentUser() user: SafeUserEntity,
    @Param('actionId') actionId: string,
    @Body() dto: UpdateGrowthActionStatusDto,
    @Req() req: RequestWithAuth
  ) {
    const action = await this.businessesService.updateGrowthActionStatus(user.id, actionId, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { action };
  }

  @Get('me/analytics')
  async getAnalytics(@CurrentUser() user: SafeUserEntity) {
    return this.businessesService.getBusinessAnalytics(user.id);
  }

  @Post('me/metrics')
  async addMetric(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateBusinessMetricDto,
    @Req() req: RequestWithAuth
  ) {
    return this.businessesService.addBusinessMetric(user.id, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
  }
}
