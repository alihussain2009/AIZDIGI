import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { MarketplaceQueryDto } from './dto/freelancer.dto';
import { FreelancersService } from './freelancers.service';

@Controller('marketplace')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles(UserRole.BUSINESS, UserRole.ADMIN)
export class MarketplaceController {
  constructor(private readonly freelancersService: FreelancersService) {}

  @Get('freelancers')
  async searchFreelancers(@Query() query: MarketplaceQueryDto) {
    return this.freelancersService.searchApprovedMarketplace(query);
  }

  @Get('freelancers/:id')
  async getFreelancerDetail(@Param('id') id: string) {
    return this.freelancersService.getPublicApprovedFreelancer(id);
  }
}
