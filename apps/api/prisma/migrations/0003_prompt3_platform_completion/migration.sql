-- AlterTable
ALTER TABLE `conversations` ADD COLUMN `expert_user_id` CHAR(36) NULL,
    ADD COLUMN `master_plan_engagement_id` CHAR(36) NULL,
    MODIFY `freelancer_id` CHAR(36) NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `notification_prefs` JSON NULL;

-- CreateTable
CREATE TABLE `growth_action_items` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `recommendation_key` VARCHAR(120) NULL,
    `title` VARCHAR(200) NOT NULL,
    `reason` TEXT NOT NULL,
    `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL DEFAULT 'HIGH',
    `status` ENUM('TO_DO', 'IN_PROGRESS', 'SNOOZED', 'COMPLETED', 'DISMISSED') NOT NULL DEFAULT 'TO_DO',
    `service_category_id` VARCHAR(64) NULL,
    `service_category_name` VARCHAR(120) NULL,
    `linked_project_id` CHAR(36) NULL,
    `origin` VARCHAR(120) NOT NULL DEFAULT 'Workspace',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `growth_action_items_business_id_status_created_at_idx`(`business_id`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `business_metrics` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `label` VARCHAR(160) NOT NULL,
    `value` VARCHAR(80) NOT NULL,
    `change_text` VARCHAR(80) NOT NULL DEFAULT 'Recorded',
    `source` VARCHAR(120) NOT NULL DEFAULT 'Manual entry',
    `recorded_at_label` VARCHAR(80) NOT NULL DEFAULT 'Today',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `business_metrics_business_id_created_at_idx`(`business_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `business_subscriptions` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `plan_id` ENUM('FREE', 'GROWTH', 'ENTERPRISE') NOT NULL DEFAULT 'FREE',
    `status` ENUM('ACTIVE', 'PROVISIONAL') NOT NULL DEFAULT 'ACTIVE',
    `ai_usage_count` INTEGER NOT NULL DEFAULT 0,
    `ai_usage_month` VARCHAR(16) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `business_subscriptions_business_id_key`(`business_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `billing_records` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `plan_id` ENUM('FREE', 'GROWTH', 'ENTERPRISE') NOT NULL DEFAULT 'FREE',
    `description` VARCHAR(255) NOT NULL,
    `amount_inr` INTEGER NOT NULL DEFAULT 0,
    `payment_mode` ENUM('FREE_TIER', 'MANUAL_RECORD', 'PROVISIONAL_UNBILLED') NOT NULL DEFAULT 'PROVISIONAL_UNBILLED',
    `status_label` VARCHAR(64) NOT NULL DEFAULT 'Recorded',
    `reference_code` VARCHAR(120) NULL,
    `notes` TEXT NULL,
    `recorded_by_user_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `billing_records_business_id_created_at_idx`(`business_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `support_tickets` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `subject` VARCHAR(200) NOT NULL,
    `category` VARCHAR(120) NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `support_tickets_user_id_status_created_at_idx`(`user_id`, `status`, `created_at`),
    INDEX `support_tickets_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `support_ticket_messages` (
    `id` CHAR(36) NOT NULL,
    `ticket_id` CHAR(36) NOT NULL,
    `sender_user_id` CHAR(36) NOT NULL,
    `sender_role` ENUM('BUSINESS', 'FREELANCER', 'ADMIN', 'EXPERT') NOT NULL,
    `body` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `support_ticket_messages_ticket_id_created_at_idx`(`ticket_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dispute_reports` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NULL,
    `reporter_user_id` CHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `reason` TEXT NOT NULL,
    `amount_inr` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    `resolution_note` TEXT NULL,
    `resolved_by_user_id` CHAR(36) NULL,
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `dispute_reports_status_created_at_idx`(`status`, `created_at`),
    INDEX `dispute_reports_reporter_user_id_created_at_idx`(`reporter_user_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `moderation_flags` (
    `id` CHAR(36) NOT NULL,
    `reporter_user_id` CHAR(36) NOT NULL,
    `target_type` ENUM('FREELANCER_PROFILE', 'PROJECT', 'OTHER') NOT NULL,
    `target_id` VARCHAR(80) NOT NULL,
    `target_label` VARCHAR(200) NOT NULL,
    `reason` TEXT NOT NULL,
    `status` ENUM('OPEN', 'ACTION_TAKEN', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    `decision_note` TEXT NULL,
    `decided_by_user_id` CHAR(36) NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `moderation_flags_status_created_at_idx`(`status`, `created_at`),
    INDEX `moderation_flags_target_type_target_id_idx`(`target_type`, `target_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `master_plan_inquiries` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `focus_option` ENUM('SPRINT', 'ONGOING', 'CUSTOM') NOT NULL DEFAULT 'ONGOING',
    `business_goal` VARCHAR(255) NOT NULL,
    `preferred_start` VARCHAR(120) NOT NULL,
    `message` TEXT NOT NULL,
    `status` ENUM('NEW', 'ASSIGNED', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `assigned_expert_user_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `master_plan_inquiries_business_id_created_at_idx`(`business_id`, `created_at`),
    INDEX `master_plan_inquiries_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `master_plan_engagements` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `expert_user_id` CHAR(36) NOT NULL,
    `inquiry_id` CHAR(36) NULL,
    `linked_project_id` CHAR(36) NULL,
    `service_focus` VARCHAR(200) NOT NULL,
    `agreed_scope` JSON NOT NULL,
    `next_due_item` VARCHAR(255) NOT NULL DEFAULT 'Initial consultation & roadmap alignment',
    `next_due_date` VARCHAR(80) NOT NULL DEFAULT 'Upcoming',
    `status` ENUM('ACTIVE', 'NEEDS_ATTENTION', 'COMPLETED') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `master_plan_engagements_business_id_key`(`business_id`),
    UNIQUE INDEX `master_plan_engagements_inquiry_id_key`(`inquiry_id`),
    INDEX `master_plan_engagements_expert_user_id_status_idx`(`expert_user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expert_meeting_reports` (
    `id` CHAR(36) NOT NULL,
    `engagement_id` CHAR(36) NOT NULL,
    `expert_user_id` CHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `mode` VARCHAR(80) NOT NULL DEFAULT 'Online call',
    `summary` TEXT NOT NULL,
    `next_steps` JSON NOT NULL,
    `attendees` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `expert_meeting_reports_engagement_id_created_at_idx`(`engagement_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expert_scope_changes` (
    `id` CHAR(36) NOT NULL,
    `engagement_id` CHAR(36) NOT NULL,
    `requested_by` VARCHAR(160) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `reason` TEXT NOT NULL,
    `impact` VARCHAR(255) NOT NULL,
    `status` ENUM('PENDING_REVIEW', 'APPROVED', 'DECLINED') NOT NULL DEFAULT 'PENDING_REVIEW',
    `decision_note` TEXT NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `expert_scope_changes_engagement_id_status_created_at_idx`(`engagement_id`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `conversations_master_plan_engagement_id_key` ON `conversations`(`master_plan_engagement_id`);

-- CreateIndex
CREATE INDEX `conversations_expert_user_id_last_message_at_idx` ON `conversations`(`expert_user_id`, `last_message_at`);

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_master_plan_engagement_id_fkey` FOREIGN KEY (`master_plan_engagement_id`) REFERENCES `master_plan_engagements`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_expert_user_id_fkey` FOREIGN KEY (`expert_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `growth_action_items` ADD CONSTRAINT `growth_action_items_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `business_metrics` ADD CONSTRAINT `business_metrics_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `business_subscriptions` ADD CONSTRAINT `business_subscriptions_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `billing_records` ADD CONSTRAINT `billing_records_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `billing_records` ADD CONSTRAINT `billing_records_recorded_by_user_id_fkey` FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_ticket_messages` ADD CONSTRAINT `support_ticket_messages_ticket_id_fkey` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_ticket_messages` ADD CONSTRAINT `support_ticket_messages_sender_user_id_fkey` FOREIGN KEY (`sender_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dispute_reports` ADD CONSTRAINT `dispute_reports_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dispute_reports` ADD CONSTRAINT `dispute_reports_reporter_user_id_fkey` FOREIGN KEY (`reporter_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dispute_reports` ADD CONSTRAINT `dispute_reports_resolved_by_user_id_fkey` FOREIGN KEY (`resolved_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_flags` ADD CONSTRAINT `moderation_flags_reporter_user_id_fkey` FOREIGN KEY (`reporter_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_flags` ADD CONSTRAINT `moderation_flags_decided_by_user_id_fkey` FOREIGN KEY (`decided_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_inquiries` ADD CONSTRAINT `master_plan_inquiries_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_inquiries` ADD CONSTRAINT `master_plan_inquiries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_inquiries` ADD CONSTRAINT `master_plan_inquiries_assigned_expert_user_id_fkey` FOREIGN KEY (`assigned_expert_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_engagements` ADD CONSTRAINT `master_plan_engagements_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_engagements` ADD CONSTRAINT `master_plan_engagements_expert_user_id_fkey` FOREIGN KEY (`expert_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_engagements` ADD CONSTRAINT `master_plan_engagements_inquiry_id_fkey` FOREIGN KEY (`inquiry_id`) REFERENCES `master_plan_inquiries`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_plan_engagements` ADD CONSTRAINT `master_plan_engagements_linked_project_id_fkey` FOREIGN KEY (`linked_project_id`) REFERENCES `projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expert_meeting_reports` ADD CONSTRAINT `expert_meeting_reports_engagement_id_fkey` FOREIGN KEY (`engagement_id`) REFERENCES `master_plan_engagements`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expert_meeting_reports` ADD CONSTRAINT `expert_meeting_reports_expert_user_id_fkey` FOREIGN KEY (`expert_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expert_scope_changes` ADD CONSTRAINT `expert_scope_changes_engagement_id_fkey` FOREIGN KEY (`engagement_id`) REFERENCES `master_plan_engagements`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
