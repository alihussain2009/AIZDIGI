import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CsrfGuard } from '../common/csrf.guard';
import {
  CurrentUser,
  Roles,
  type RequestWithAuth,
  type SafeUserEntity,
} from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import {
  CreateCertificationDto,
  CreatePortfolioItemDto,
  SetFreelancerServicesDto,
  SubmitVerificationDto,
  UpdateFreelancerProfileDto,
} from './dto/freelancer.dto';
import { FreelancersService } from './freelancers.service';

@Controller('freelancers')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.FREELANCER)
export class FreelancersController {
  constructor(private readonly freelancersService: FreelancersService) {}

  @Get('me')
  async getMyProfile(@CurrentUser() user: SafeUserEntity) {
    const freelancer = await this.freelancersService.getOrCreateForUser(user.id);
    return { freelancer };
  }

  @Patch('me')
  async updateMyProfile(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: UpdateFreelancerProfileDto,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.updateMyProfile(user, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Put('me/services')
  async setServices(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: SetFreelancerServicesDto,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.setMyServices(user, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Post('me/portfolio')
  async addPortfolioItem(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreatePortfolioItemDto,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.addPortfolioItem(user, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Delete('me/portfolio/:itemId')
  async removePortfolioItem(
    @CurrentUser() user: SafeUserEntity,
    @Param('itemId') itemId: string,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.removePortfolioItem(user, itemId, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Post('me/certifications')
  async addCertification(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateCertificationDto,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.addCertification(user, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Delete('me/certifications/:certId')
  async removeCertification(
    @CurrentUser() user: SafeUserEntity,
    @Param('certId') certId: string,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.removeCertification(user, certId, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }

  @Post('me/verification/submit')
  async submitVerification(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: SubmitVerificationDto,
    @Req() req: RequestWithAuth
  ) {
    const freelancer = await this.freelancersService.submitForVerification(user, dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
      requestId: req.requestId,
    });
    return { freelancer };
  }
}
