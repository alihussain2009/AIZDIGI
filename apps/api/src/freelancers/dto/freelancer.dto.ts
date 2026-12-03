import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const PRICING_MODELS = [
  'Hourly',
  'Daily',
  'Project',
  'Milestone',
  'Campaign',
  'Custom',
  'HOURLY',
  'DAILY',
  'PROJECT',
  'MILESTONE',
  'CAMPAIGN',
  'CUSTOM',
];

const AVAILABILITY_VALUES = [
  'Available now',
  'Available in 1 week',
  'Limited availability',
  'Unavailable',
  'AVAILABLE_NOW',
  'AVAILABLE_IN_1_WEEK',
  'LIMITED_AVAILABILITY',
  'UNAVAILABLE',
];

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class UpdateFreelancerProfileDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  headline?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(4000)
  bio?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYears?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(160)
  location?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(160)
  serviceArea?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  languages?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  skills?: string[];

  @IsOptional()
  @IsIn(PRICING_MODELS)
  pricingModel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  startingPrice?: number;

  @IsOptional()
  @IsIn(AVAILABILITY_VALUES)
  availability?: string;
}

export class FreelancerServiceSelectionItemDto {
  @IsString()
  @MaxLength(80)
  categoryIdOrSlug!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(160)
  customTitle?: string;

  @IsOptional()
  @IsIn(PRICING_MODELS)
  pricingModel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  rateAmount?: number;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class SetFreelancerServicesDto {
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => FreelancerServiceSelectionItemDto)
  services!: FreelancerServiceSelectionItemDto[];
}

export class CreatePortfolioItemDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  categoryIdOrSlug?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  externalUrl?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @IsOptional()
  @IsUUID()
  fileId?: string;
}

export class CreateCertificationDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name!: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  issuer!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1960)
  @Max(2100)
  issueYear!: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  credentialUrl?: string;

  @IsOptional()
  @IsUUID()
  fileId?: string;
}

export class SubmitVerificationDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  identityDocType!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  portfolioLink?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @IsUUID()
  verificationDocFileId?: string;
}

export class MarketplaceQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  q?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  skill?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  location?: string;

  @IsOptional()
  @IsIn(PRICING_MODELS)
  pricingModel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  minExperience?: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  hasCertifications?: string;

  @IsOptional()
  @IsIn(AVAILABILITY_VALUES)
  availability?: string;

  @IsOptional()
  @IsIn(['relevance', 'price_asc', 'price_desc', 'experience_desc'])
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'experience_desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
