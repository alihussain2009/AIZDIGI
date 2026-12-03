-- CreateTable
CREATE TABLE `stored_files` (
    `id` CHAR(36) NOT NULL,
    `owner_user_id` CHAR(36) NOT NULL,
    `purpose` ENUM('PORTFOLIO_WORK', 'CERTIFICATION_DOC', 'VERIFICATION_DOC', 'PROJECT_DELIVERABLE', 'HIRING_ATTACHMENT', 'MESSAGE_ATTACHMENT') NOT NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `stored_filename` VARCHAR(255) NOT NULL,
    `relative_path` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(120) NOT NULL,
    `size_bytes` INTEGER NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `stored_files_stored_filename_key`(`stored_filename`),
    INDEX `stored_files_owner_user_id_purpose_idx`(`owner_user_id`, `purpose`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `freelancer_profiles` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `headline` VARCHAR(200) NOT NULL DEFAULT '',
    `bio` TEXT NOT NULL,
    `avatar_url` VARCHAR(500) NOT NULL DEFAULT '',
    `experience_years` INTEGER NOT NULL DEFAULT 0,
    `location` VARCHAR(160) NOT NULL DEFAULT '',
    `service_area` VARCHAR(160) NOT NULL DEFAULT '',
    `languages` JSON NOT NULL,
    `skills` JSON NOT NULL,
    `pricing_model` ENUM('HOURLY', 'DAILY', 'PROJECT', 'MILESTONE', 'CAMPAIGN', 'CUSTOM') NOT NULL DEFAULT 'PROJECT',
    `starting_price` INTEGER NOT NULL DEFAULT 0,
    `availability` ENUM('AVAILABLE_NOW', 'AVAILABLE_IN_1_WEEK', 'LIMITED_AVAILABILITY', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE_NOW',
    `verification_status` ENUM('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'DRAFT',
    `verification_feedback` TEXT NULL,
    `identity_doc_type` VARCHAR(120) NULL,
    `verification_doc_file_id` CHAR(36) NULL,
    `identity_verified` BOOLEAN NOT NULL DEFAULT false,
    `work_samples_verified` BOOLEAN NOT NULL DEFAULT false,
    `certifications_verified` BOOLEAN NOT NULL DEFAULT false,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `submitted_at` DATETIME(3) NULL,
    `approved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `freelancer_profiles_user_id_key`(`user_id`),
    INDEX `freelancer_profiles_verification_status_is_published_idx`(`verification_status`, `is_published`),
    INDEX `freelancer_profiles_pricing_model_starting_price_idx`(`pricing_model`, `starting_price`),
    INDEX `freelancer_profiles_experience_years_idx`(`experience_years`),
    INDEX `freelancer_profiles_location_idx`(`location`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `freelancer_services` (
    `id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `category_id` CHAR(36) NOT NULL,
    `custom_title` VARCHAR(160) NULL,
    `pricing_model` ENUM('HOURLY', 'DAILY', 'PROJECT', 'MILESTONE', 'CAMPAIGN', 'CUSTOM') NOT NULL DEFAULT 'PROJECT',
    `rate_amount` INTEGER NOT NULL DEFAULT 0,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `freelancer_services_category_id_idx`(`category_id`),
    UNIQUE INDEX `freelancer_services_freelancer_id_category_id_key`(`freelancer_id`, `category_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `portfolio_items` (
    `id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `category_id` CHAR(36) NULL,
    `title` VARCHAR(180) NOT NULL,
    `description` TEXT NULL,
    `external_url` VARCHAR(500) NULL,
    `image_url` VARCHAR(500) NULL,
    `file_id` CHAR(36) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `portfolio_items_freelancer_id_sort_order_idx`(`freelancer_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `certifications` (
    `id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `issuer` VARCHAR(180) NOT NULL,
    `issue_year` INTEGER NOT NULL,
    `credential_url` VARCHAR(500) NULL,
    `file_id` CHAR(36) NULL,
    `is_verified` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `certifications_freelancer_id_idx`(`freelancer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification_reviews` (
    `id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `actor_user_id` CHAR(36) NOT NULL,
    `decision` ENUM('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'SUSPENDED') NOT NULL,
    `reason` TEXT NULL,
    `identity_doc_type` VARCHAR(120) NULL,
    `portfolio_url_snapshot` VARCHAR(500) NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `verification_reviews_freelancer_id_created_at_idx`(`freelancer_id`, `created_at`),
    INDEX `verification_reviews_decision_created_at_idx`(`decision`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hiring_requests` (
    `id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `service_category_id` CHAR(36) NULL,
    `service_category_name` VARCHAR(120) NOT NULL,
    `project_title` VARCHAR(200) NOT NULL,
    `scope_requirements` TEXT NOT NULL,
    `budget` INTEGER NOT NULL,
    `pricing_model` ENUM('HOURLY', 'DAILY', 'PROJECT', 'MILESTONE', 'CAMPAIGN', 'CUSTOM') NOT NULL,
    `timeline` VARCHAR(120) NOT NULL,
    `additional_terms` TEXT NULL,
    `attachment_file_id` CHAR(36) NULL,
    `status` ENUM('REQUESTED', 'NEGOTIATING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED') NOT NULL DEFAULT 'REQUESTED',
    `current_version` INTEGER NOT NULL DEFAULT 1,
    `business_accepted_version` INTEGER NULL,
    `freelancer_accepted_version` INTEGER NULL,
    `decline_reason` TEXT NULL,
    `withdraw_reason` TEXT NULL,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `hiring_requests_business_id_status_created_at_idx`(`business_id`, `status`, `created_at`),
    INDEX `hiring_requests_freelancer_id_status_created_at_idx`(`freelancer_id`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hiring_proposal_versions` (
    `id` CHAR(36) NOT NULL,
    `hiring_request_id` CHAR(36) NOT NULL,
    `version` INTEGER NOT NULL,
    `proposed_by_actor` ENUM('BUSINESS', 'FREELANCER') NOT NULL,
    `proposed_by_user_id` CHAR(36) NOT NULL,
    `budget` INTEGER NOT NULL,
    `pricing_model` ENUM('HOURLY', 'DAILY', 'PROJECT', 'MILESTONE', 'CAMPAIGN', 'CUSTOM') NOT NULL,
    `timeline` VARCHAR(120) NOT NULL,
    `scope_requirements` TEXT NOT NULL,
    `additional_terms` TEXT NULL,
    `notes` TEXT NULL,
    `attachment_file_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `hiring_proposal_versions_hiring_request_id_created_at_idx`(`hiring_request_id`, `created_at`),
    UNIQUE INDEX `hiring_proposal_versions_hiring_request_id_version_key`(`hiring_request_id`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `engagements` (
    `id` CHAR(36) NOT NULL,
    `hiring_request_id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `accepted_version` INTEGER NOT NULL,
    `agreed_budget` INTEGER NOT NULL,
    `agreed_pricing_model` ENUM('HOURLY', 'DAILY', 'PROJECT', 'MILESTONE', 'CAMPAIGN', 'CUSTOM') NOT NULL,
    `agreed_timeline` VARCHAR(120) NOT NULL,
    `agreed_scope` TEXT NOT NULL,
    `agreed_terms` TEXT NULL,
    `status` ENUM('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    `accepted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `engagements_hiring_request_id_key`(`hiring_request_id`),
    INDEX `engagements_business_id_status_idx`(`business_id`, `status`),
    INDEX `engagements_freelancer_id_status_idx`(`freelancer_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` CHAR(36) NOT NULL,
    `engagement_id` CHAR(36) NOT NULL,
    `hiring_request_id` CHAR(36) NOT NULL,
    `business_id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `service_category_name` VARCHAR(120) NOT NULL,
    `status` ENUM('NOT_STARTED', 'ACTIVE', 'SUBMITTED_FOR_REVIEW', 'CHANGES_REQUESTED', 'COMPLETED', 'PAUSED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    `progress_percentage` INTEGER NOT NULL DEFAULT 0,
    `start_date` DATETIME(3) NULL,
    `expected_end_date` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `projects_engagement_id_key`(`engagement_id`),
    UNIQUE INDEX `projects_hiring_request_id_key`(`hiring_request_id`),
    INDEX `projects_business_id_status_idx`(`business_id`, `status`),
    INDEX `projects_freelancer_id_status_idx`(`freelancer_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `project_milestones` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 1,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `due_date` DATETIME(3) NULL,
    `due_date_label` VARCHAR(80) NOT NULL DEFAULT '',
    `amount` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('UPCOMING', 'DUE_SOON', 'DELIVERED', 'CHANGES_REQUESTED', 'APPROVED') NOT NULL DEFAULT 'UPCOMING',
    `review_feedback` TEXT NULL,
    `reviewed_by_user_id` CHAR(36) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `project_milestones_project_id_sort_order_idx`(`project_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `deliverables` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NOT NULL,
    `milestone_id` CHAR(36) NOT NULL,
    `uploaded_by_user_id` CHAR(36) NOT NULL,
    `file_id` CHAR(36) NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `deliverables_project_id_created_at_idx`(`project_id`, `created_at`),
    UNIQUE INDEX `deliverables_milestone_id_version_key`(`milestone_id`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `project_change_requests` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NOT NULL,
    `requested_by_user_id` CHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `reason` TEXT NOT NULL,
    `impact` TEXT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'DECLINED') NOT NULL DEFAULT 'PENDING',
    `decided_by_user_id` CHAR(36) NULL,
    `decided_at` DATETIME(3) NULL,
    `decision_note` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `project_change_requests_project_id_status_idx`(`project_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `project_activities` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NOT NULL,
    `actor_user_id` CHAR(36) NULL,
    `action` VARCHAR(120) NOT NULL,
    `summary` VARCHAR(500) NOT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `project_activities_project_id_created_at_idx`(`project_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversations` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NULL,
    `hiring_request_id` CHAR(36) NULL,
    `business_id` CHAR(36) NOT NULL,
    `freelancer_id` CHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `last_message_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `conversations_project_id_key`(`project_id`),
    UNIQUE INDEX `conversations_hiring_request_id_key`(`hiring_request_id`),
    INDEX `conversations_business_id_last_message_at_idx`(`business_id`, `last_message_at`),
    INDEX `conversations_freelancer_id_last_message_at_idx`(`freelancer_id`, `last_message_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversation_participants` (
    `id` CHAR(36) NOT NULL,
    `conversation_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `role` ENUM('BUSINESS', 'FREELANCER', 'ADMIN', 'EXPERT') NOT NULL,
    `last_read_at` DATETIME(3) NULL,
    `joined_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `conversation_participants_user_id_idx`(`user_id`),
    UNIQUE INDEX `conversation_participants_conversation_id_user_id_key`(`conversation_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `messages` (
    `id` CHAR(36) NOT NULL,
    `conversation_id` CHAR(36) NOT NULL,
    `sender_user_id` CHAR(36) NOT NULL,
    `sender_role` ENUM('BUSINESS', 'FREELANCER', 'ADMIN', 'EXPERT') NOT NULL,
    `body` TEXT NOT NULL,
    `attachment_file_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `messages_conversation_id_created_at_idx`(`conversation_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `type` ENUM('HIRING', 'PROJECT', 'VERIFICATION', 'MESSAGE', 'SYSTEM') NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `message` VARCHAR(500) NOT NULL,
    `link_view` VARCHAR(80) NULL,
    `record_id` CHAR(36) NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `read_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_user_id_is_read_created_at_idx`(`user_id`, `is_read`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stored_files` ADD CONSTRAINT `stored_files_owner_user_id_fkey` FOREIGN KEY (`owner_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `freelancer_profiles` ADD CONSTRAINT `freelancer_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `freelancer_profiles` ADD CONSTRAINT `freelancer_profiles_verification_doc_file_id_fkey` FOREIGN KEY (`verification_doc_file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `freelancer_services` ADD CONSTRAINT `freelancer_services_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `freelancer_services` ADD CONSTRAINT `freelancer_services_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `service_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portfolio_items` ADD CONSTRAINT `portfolio_items_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portfolio_items` ADD CONSTRAINT `portfolio_items_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `service_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portfolio_items` ADD CONSTRAINT `portfolio_items_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certifications` ADD CONSTRAINT `certifications_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certifications` ADD CONSTRAINT `certifications_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_reviews` ADD CONSTRAINT `verification_reviews_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_reviews` ADD CONSTRAINT `verification_reviews_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_requests` ADD CONSTRAINT `hiring_requests_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_requests` ADD CONSTRAINT `hiring_requests_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_requests` ADD CONSTRAINT `hiring_requests_service_category_id_fkey` FOREIGN KEY (`service_category_id`) REFERENCES `service_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_requests` ADD CONSTRAINT `hiring_requests_attachment_file_id_fkey` FOREIGN KEY (`attachment_file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_proposal_versions` ADD CONSTRAINT `hiring_proposal_versions_hiring_request_id_fkey` FOREIGN KEY (`hiring_request_id`) REFERENCES `hiring_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_proposal_versions` ADD CONSTRAINT `hiring_proposal_versions_proposed_by_user_id_fkey` FOREIGN KEY (`proposed_by_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `hiring_proposal_versions` ADD CONSTRAINT `hiring_proposal_versions_attachment_file_id_fkey` FOREIGN KEY (`attachment_file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `engagements` ADD CONSTRAINT `engagements_hiring_request_id_fkey` FOREIGN KEY (`hiring_request_id`) REFERENCES `hiring_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `engagements` ADD CONSTRAINT `engagements_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `engagements` ADD CONSTRAINT `engagements_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_engagement_id_fkey` FOREIGN KEY (`engagement_id`) REFERENCES `engagements`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_hiring_request_id_fkey` FOREIGN KEY (`hiring_request_id`) REFERENCES `hiring_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_milestones` ADD CONSTRAINT `project_milestones_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_milestones` ADD CONSTRAINT `project_milestones_reviewed_by_user_id_fkey` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliverables` ADD CONSTRAINT `deliverables_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliverables` ADD CONSTRAINT `deliverables_milestone_id_fkey` FOREIGN KEY (`milestone_id`) REFERENCES `project_milestones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliverables` ADD CONSTRAINT `deliverables_uploaded_by_user_id_fkey` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliverables` ADD CONSTRAINT `deliverables_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_change_requests` ADD CONSTRAINT `project_change_requests_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_change_requests` ADD CONSTRAINT `project_change_requests_requested_by_user_id_fkey` FOREIGN KEY (`requested_by_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_change_requests` ADD CONSTRAINT `project_change_requests_decided_by_user_id_fkey` FOREIGN KEY (`decided_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_activities` ADD CONSTRAINT `project_activities_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_activities` ADD CONSTRAINT `project_activities_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_hiring_request_id_fkey` FOREIGN KEY (`hiring_request_id`) REFERENCES `hiring_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_business_id_fkey` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `freelancer_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_participants` ADD CONSTRAINT `conversation_participants_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_participants` ADD CONSTRAINT `conversation_participants_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_sender_user_id_fkey` FOREIGN KEY (`sender_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_attachment_file_id_fkey` FOREIGN KEY (`attachment_file_id`) REFERENCES `stored_files`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

