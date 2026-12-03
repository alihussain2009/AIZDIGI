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

export class CreateMilestoneDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  dueDateLabel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  amount?: number;
}

export class SubmitDeliverableDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @IsOptional()
  @IsUUID()
  fileId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class RequestMilestoneChangesDto {
  @Trim()
  @IsString()
  @MinLength(3, { message: 'Please provide clear feedback describing requested changes.' })
  @MaxLength(2000)
  feedback!: string;
}

export class UpdateProjectStatusDto {
  @IsIn(['NOT_STARTED', 'ACTIVE', 'PAUSED', 'CANCELLED'])
  status!: 'NOT_STARTED' | 'ACTIVE' | 'PAUSED' | 'CANCELLED';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CreateProjectChangeRequestDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  reason!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  impact?: string;
}

export class DecideChangeRequestDto {
  @IsIn(['APPROVED', 'DECLINED'])
  decision!: 'APPROVED' | 'DECLINED';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  decisionNote?: string;
}
