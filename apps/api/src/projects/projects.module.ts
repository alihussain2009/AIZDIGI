import {
  Body,
  Controller,
  Get,
  Module,
  Param,
  Patch,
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
  CreateMilestoneDto,
  CreateProjectChangeRequestDto,
  DecideChangeRequestDto,
  RequestMilestoneChangesDto,
  SubmitDeliverableDto,
  UpdateProjectStatusDto,
} from './dto/project.dto';
import { ProjectsService } from './projects.service';

@Controller('engagements')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles(UserRole.BUSINESS, UserRole.FREELANCER)
export class EngagementsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async listMyEngagements(@CurrentUser() user: SafeUserEntity) {
    const engagements = await this.projectsService.listEngagementsForUser(user);
    return { engagements };
  }
}

@Controller('projects')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.BUSINESS, UserRole.FREELANCER)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async listProjects(@CurrentUser() user: SafeUserEntity) {
    const projects = await this.projectsService.listProjectsForUser(user);
    return { projects };
  }

  @Get(':id')
  async getProject(@Param('id') id: string, @CurrentUser() user: SafeUserEntity) {
    const project = await this.projectsService.getProjectByIdForUser(id, user);
    return { project };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateProjectStatusDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.updateProjectStatus(
      id,
      user,
      dto,
      this.meta(req)
    );
    return { project };
  }

  @Post(':id/milestones')
  async createMilestone(
    @Param('id') id: string,
    @Body() dto: CreateMilestoneDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.createMilestone(id, user, dto, this.meta(req));
    return { project };
  }

  @Post(':id/milestones/:milestoneId/deliverables')
  @Roles(UserRole.FREELANCER)
  async submitDeliverable(
    @Param('id') id: string,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: SubmitDeliverableDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.submitDeliverable(
      id,
      milestoneId,
      user,
      dto,
      this.meta(req)
    );
    return { project };
  }

  @Post(':id/milestones/:milestoneId/approve')
  @Roles(UserRole.BUSINESS)
  async approveMilestone(
    @Param('id') id: string,
    @Param('milestoneId') milestoneId: string,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.approveMilestone(
      id,
      milestoneId,
      user,
      this.meta(req)
    );
    return { project };
  }

  @Post(':id/milestones/:milestoneId/request-changes')
  @Roles(UserRole.BUSINESS)
  async requestMilestoneChanges(
    @Param('id') id: string,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: RequestMilestoneChangesDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.requestMilestoneChanges(
      id,
      milestoneId,
      user,
      dto,
      this.meta(req)
    );
    return { project };
  }

  @Post(':id/complete')
  @Roles(UserRole.BUSINESS)
  async completeProject(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.completeProject(id, user, this.meta(req));
    return { project };
  }

  @Post(':id/change-requests')
  async createChangeRequest(
    @Param('id') id: string,
    @Body() dto: CreateProjectChangeRequestDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.createChangeRequest(id, user, dto, this.meta(req));
    return { project };
  }

  @Post(':id/change-requests/:crId/decide')
  async decideChangeRequest(
    @Param('id') id: string,
    @Param('crId') crId: string,
    @Body() dto: DecideChangeRequestDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const project = await this.projectsService.decideChangeRequest(
      id,
      crId,
      user,
      dto,
      this.meta(req)
    );
    return { project };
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
  controllers: [ProjectsController, EngagementsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
