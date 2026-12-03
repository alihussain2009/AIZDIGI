import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface PublicServiceCategoryDto {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  sortOrder: number;
}

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async listActiveCategories(): Promise<PublicServiceCategoryDto[]> {
    const rows = await this.prisma.serviceCategory.findMany({
      where: {
        isActive: true,
        isRetired: false,
      },
      orderBy: {
        sortOrder: 'asc',
      },
      select: {
        id: true,
        code: true,
        slug: true,
        name: true,
        description: true,
        iconName: true,
        sortOrder: true,
      },
    });

    return rows;
  }
}

@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  async getAllActive() {
    const categories = await this.servicesService.listActiveCategories();
    return {
      categories,
      total: categories.length,
    };
  }
}

@Module({
  controllers: [ServicesController],
  providers: [ServicesService],
  exports: [ServicesService],
})
export class ServicesModule {}
