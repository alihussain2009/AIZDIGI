import { Module } from '@nestjs/common';
import { FreelancersController } from './freelancers.controller';
import { FreelancersService } from './freelancers.service';
import { MarketplaceController } from './marketplace.controller';

@Module({
  controllers: [FreelancersController, MarketplaceController],
  providers: [FreelancersService],
  exports: [FreelancersService],
})
export class FreelancersModule {}
