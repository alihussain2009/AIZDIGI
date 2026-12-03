import {
  Body,
  Controller,
  Get,
  Module,
  Param,
  Post,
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
  AcceptProposalDto,
  CreateCounterProposalDto,
  CreateHiringRequestDto,
  DeclineOrWithdrawHiringDto,
  OptionalWithdrawHiringDto,
} from './dto/hiring.dto';
import { HiringService } from './hiring.service';

@Controller('hiring-requests')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.BUSINESS, UserRole.FREELANCER)
export class HiringController {
  constructor(private readonly hiringService: HiringService) {}

  @Get()
  async listMyRequests(@CurrentUser() user: SafeUserEntity) {
    const requests = await this.hiringService.listForUser(user);
    return { requests };
  }

  @Get(':id')
  async getRequest(@Param('id') id: string, @CurrentUser() user: SafeUserEntity) {
    const request = await this.hiringService.getByIdForUser(id, user);
    return { request };
  }

  @Post()
  @Roles(UserRole.BUSINESS)
  async createRequest(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateHiringRequestDto,
    @Req() req: RequestWithAuth
  ) {
    const request = await this.hiringService.createRequest(user, dto, this.meta(req));
    return { request };
  }

  @Post(':id/counter-proposals')
  async counterPropose(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateCounterProposalDto,
    @Req() req: RequestWithAuth
  ) {
    const request = await this.hiringService.createCounterProposal(
      id,
      user,
      dto,
      this.meta(req)
    );
    return { request };
  }

  @Post(':id/accept')
  async acceptLatest(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: AcceptProposalDto,
    @Req() req: RequestWithAuth
  ) {
    const request = await this.hiringService.acceptLatestProposal(id, user, dto, this.meta(req));
    return { request };
  }

  @Post(':id/decline')
  @Roles(UserRole.FREELANCER)
  async decline(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: DeclineOrWithdrawHiringDto,
    @Req() req: RequestWithAuth
  ) {
    const request = await this.hiringService.declineRequest(id, user, dto, this.meta(req));
    return { request };
  }

  @Post(':id/withdraw')
  @Roles(UserRole.BUSINESS)
  async withdraw(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() body: OptionalWithdrawHiringDto,
    @Req() req: RequestWithAuth
  ) {
    const request = await this.hiringService.withdrawRequest(
      id,
      user,
      body?.reason,
      this.meta(req)
    );
    return { request };
  }

  private meta(req: RequestWithAuth) {
    return {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}

@Module({
  controllers: [HiringController],
  providers: [HiringService],
  exports: [HiringService],
})
export class HiringModule {}
