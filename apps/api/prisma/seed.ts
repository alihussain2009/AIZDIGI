import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SeedCategoryDefinition {
  code: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  sortOrder: number;
}

/**
 * 12 canonical AIZDIGI service categories aligned with PRD section 14 and frontend routes.
 */
export const OFFICIAL_SERVICE_CATEGORIES: SeedCategoryDefinition[] = [
  {
    code: 'cat_1',
    slug: 'branding',
    name: 'Branding',
    description: 'Brand style, colors, and packaging direction',
    iconName: 'Palette',
    sortOrder: 1,
  },
  {
    code: 'cat_2',
    slug: 'logo-design',
    name: 'Logo & Visual Design',
    description: 'Logos, graphics, and print-ready artwork',
    iconName: 'PenTool',
    sortOrder: 2,
  },
  {
    code: 'cat_3',
    slug: 'website-development',
    name: 'Website Design & Development',
    description: 'Store design, user experience, and site setup',
    iconName: 'Monitor',
    sortOrder: 3,
  },
  {
    code: 'cat_4',
    slug: 'photography',
    name: 'Product Photography',
    description: 'Product photos, lifestyle shoots, and image editing',
    iconName: 'Camera',
    sortOrder: 4,
  },
  {
    code: 'cat_5',
    slug: 'video-editing',
    name: 'Video Editing',
    description: 'Short product reels, demos, and promotional videos',
    iconName: 'Video',
    sortOrder: 5,
  },
  {
    code: 'cat_6',
    slug: 'social-media-management',
    name: 'Social Media Management',
    description: 'Content calendars, posting, and audience engagement',
    iconName: 'Share2',
    sortOrder: 6,
  },
  {
    code: 'cat_7',
    slug: 'performance-marketing',
    name: 'Paid Advertising',
    description: 'Instagram, Facebook, and Google ad campaigns',
    iconName: 'TrendingUp',
    sortOrder: 7,
  },
  {
    code: 'cat_8',
    slug: 'seo',
    name: 'SEO & Search Growth',
    description: 'Search rankings, keywords, and page optimization',
    iconName: 'Search',
    sortOrder: 8,
  },
  {
    code: 'cat_9',
    slug: 'content-writing',
    name: 'Copywriting & Content',
    description: 'Website copy, product descriptions, and articles',
    iconName: 'FileText',
    sortOrder: 9,
  },
  {
    code: 'cat_10',
    slug: 'influencer-services',
    name: 'Influencer Marketing',
    description: 'Creator partnerships and campaign coordination',
    iconName: 'Megaphone',
    sortOrder: 10,
  },
  {
    code: 'cat_11',
    slug: 'analytics',
    name: 'Analytics & Tracking',
    description: 'Store tracking, funnels, and performance reports',
    iconName: 'BarChart3',
    sortOrder: 11,
  },
  {
    code: 'cat_12',
    slug: 'business-consultancy',
    name: 'Business Consulting',
    description: 'Growth planning, operations, and pricing advice',
    iconName: 'Briefcase',
    sortOrder: 12,
  },
];

export async function seedServiceCategories(client: PrismaClient = prisma): Promise<number> {
  for (const category of OFFICIAL_SERVICE_CATEGORIES) {
    await client.serviceCategory.upsert({
      where: { slug: category.slug },
      update: {
        code: category.code,
        name: category.name,
        description: category.description,
        iconName: category.iconName,
        sortOrder: category.sortOrder,
        isActive: true,
        isRetired: false,
      },
      create: {
        code: category.code,
        slug: category.slug,
        name: category.name,
        description: category.description,
        iconName: category.iconName,
        sortOrder: category.sortOrder,
        isActive: true,
        isRetired: false,
      },
    });
  }
  return OFFICIAL_SERVICE_CATEGORIES.length;
}

async function main() {
  const count = await seedServiceCategories(prisma);
  console.log(`Seeded ${count} official AIZDIGI service categories idempotently.`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
