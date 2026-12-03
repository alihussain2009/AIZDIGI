import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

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

export class CreateHiringRequestDto {
  @IsUUID()
  freelancerId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  serviceCategoryIdOrSlug?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  serviceCategory?: string;

  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  projectTitle!: string;

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  scopeRequirements!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000000)
  budget!: number;

  @IsIn(PRICING_MODELS)
  pricingModel!: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  timeline!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  additionalTerms?: string;

  @IsOptional()
  @IsUUID()
  attachmentFileId?: string;
}

export class CreateCounterProposalDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000000)
  budget!: number;

  @IsOptional()
  @IsIn(PRICING_MODELS)
  pricingModel?: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  timeline!: string;

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  scopeRequirements!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  additionalTerms?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @IsUUID()
  attachmentFileId?: string;
}

export class AcceptProposalDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}

export class DeclineOrWithdrawHiringDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason!: string;
}

export class OptionalWithdrawHiringDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
