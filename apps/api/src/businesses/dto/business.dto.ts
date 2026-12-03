import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpsertBusinessDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  industry?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  type?: string;

  @IsOptional()
  @IsIn(['Idea', 'Early Stage', 'Growing', 'Established', 'IDEA', 'EARLY_STAGE', 'GROWING', 'ESTABLISHED'])
  stage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  targetAudience?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  goals?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  monthlyBudget?: string;

  @IsOptional()
  @IsIn(['None', 'Basic', 'Established', 'NONE', 'BASIC', 'ESTABLISHED'])
  currentPresence?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  socialMediaStatus?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  marketingActivities?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  teamSize?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  primaryChallenges?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  onboardingStep?: number;

  @IsOptional()
  @IsBoolean()
  onboardingCompleted?: boolean;

  @IsOptional()
  @IsIn(['onboarding', 'business_profile', 'advisor_context'])
  source?: 'onboarding' | 'business_profile' | 'advisor_context';
}

export class CreateGrowthActionDto {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsString()
  @MaxLength(1500)
  reason!: string;

  @IsIn(['High', 'Medium', 'Low'])
  priority!: 'High' | 'Medium' | 'Low';

  @IsOptional()
  @IsString()
  @MaxLength(64)
  serviceCategoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  serviceCategoryName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  origin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  recommendationKey?: string;
}

export class UpdateGrowthActionStatusDto {
  @IsIn(['To do', 'In progress', 'Snoozed', 'Completed', 'Dismissed'])
  status!: 'To do' | 'In progress' | 'Snoozed' | 'Completed' | 'Dismissed';
}

export class CreateBusinessMetricDto {
  @IsString()
  @MaxLength(160)
  label!: string;

  @IsString()
  @MaxLength(80)
  value!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  source?: string;
}
