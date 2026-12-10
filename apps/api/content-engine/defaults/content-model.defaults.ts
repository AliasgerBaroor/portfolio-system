
import type { ApplicationType, ContentFieldType } from "@prisma/client";

export interface DefaultContentField {
    name: string;
    key: string;
    description?: string;
    type: ContentFieldType;
    isRequired?: boolean;
    isUnique?: boolean;
    isArray?: boolean;
    sortOrder: number;
    validation?: Record<string, unknown>;
    options?: unknown;
    uiConfig?: Record<string, unknown>;
    children?: DefaultContentField[];
}

export interface DefaultContentModel {
    name: string;
    slug: string;
    description: string;
    fields: DefaultContentField[];
}

type ApplicationContentModelDefaults = Record<
    ApplicationType,
    DefaultContentModel[]
>;

const websiteDefaults: DefaultContentModel[] = [
    {
        name: "Pages",
        slug: "pages",
        description: "Website pages such as Home, About and Contact.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Content", key: "content", type: "RICH_TEXT", sortOrder: 2 },
            { name: "Featured Image", key: "featuredImage", type: "IMAGE", sortOrder: 3 },
            { name: "SEO Title", key: "seoTitle", type: "TEXT", sortOrder: 4 },
            { name: "SEO Description", key: "seoDescription", type: "TEXT", sortOrder: 5 },
        ],
    },
    {
        name: "Services",
        slug: "services",
        description: "Services and offerings provided by the business.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 3 },
            { name: "Icon", key: "icon", type: "IMAGE", sortOrder: 4 },
            { name: "Featured", key: "featured", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Team Members",
        slug: "team-members",
        description: "Company employees, founders and leadership.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Role", key: "role", type: "TEXT", isRequired: true, sortOrder: 1 },
            { name: "Biography", key: "biography", type: "RICH_TEXT", sortOrder: 2 },
            { name: "Photo", key: "photo", type: "IMAGE", sortOrder: 3 },
            { name: "Email", key: "email", type: "EMAIL", sortOrder: 4 },
        ],
    },
    {
        name: "Testimonials",
        slug: "testimonials",
        description: "Customer reviews and testimonials.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Role", key: "role", type: "TEXT", sortOrder: 1 },
            { name: "Company", key: "company", type: "TEXT", sortOrder: 2 },
            { name: "Quote", key: "quote", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Avatar", key: "avatar", type: "IMAGE", sortOrder: 4 },
            { name: "Rating", key: "rating", type: "NUMBER", sortOrder: 5 },
        ],
    },
    {
        name: "FAQs",
        slug: "faqs",
        description: "Frequently asked questions and answers.",
        fields: [
            { name: "Question", key: "question", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Answer", key: "answer", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 2 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 3 },
        ],
    },
    {
        name: "Blog Posts",
        slug: "blog-posts",
        description: "Articles, news and website announcements.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Excerpt", key: "excerpt", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Cover Image", key: "coverImage", type: "IMAGE", sortOrder: 4 },
            { name: "Author", key: "author", type: "TEXT", sortOrder: 5 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 6 },
        ],
    },
];

const portfolioDefaults: DefaultContentModel[] = [
    {
        name: "Projects",
        slug: "projects",
        description: "Projects, case studies and completed professional work.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 3 },
            { name: "Cover Image", key: "coverImage", type: "IMAGE", sortOrder: 4 },
            { name: "Project URL", key: "projectUrl", type: "TEXT", sortOrder: 5 },
            { name: "Repository URL", key: "repositoryUrl", type: "TEXT", sortOrder: 6 },
            { name: "Technologies", key: "technologies", type: "TEXT", isArray: true, sortOrder: 7 },
            { name: "Featured", key: "featured", type: "BOOLEAN", sortOrder: 8 },
        ],
    },
    {
        name: "Experience",
        slug: "experience",
        description: "Employment, freelance work and professional experience.",
        fields: [
            { name: "Company", key: "company", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Role", key: "role", type: "TEXT", isRequired: true, sortOrder: 1 },
            { name: "Employment Type", key: "employmentType", type: "TEXT", sortOrder: 2 },
            { name: "Location", key: "location", type: "TEXT", sortOrder: 3 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 4 },
            { name: "Start Date", key: "startDate", type: "DATETIME", sortOrder: 5 },
            { name: "End Date", key: "endDate", type: "DATETIME", sortOrder: 6 },
            { name: "Currently Working", key: "currentlyWorking", type: "BOOLEAN", sortOrder: 7 },
            { name: "Company Logo", key: "companyLogo", type: "IMAGE", sortOrder: 8 },
        ],
    },
    {
        name: "Skills",
        slug: "skills",
        description: "Technical skills, tools and areas of expertise.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isUnique: true, sortOrder: 1 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 2 },
            { name: "Proficiency", key: "proficiency", type: "NUMBER", sortOrder: 3 },
            { name: "Icon", key: "icon", type: "IMAGE", sortOrder: 4 },
            { name: "Featured", key: "featured", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Services",
        slug: "services",
        description: "Professional services and offerings.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 3 },
            { name: "Icon", key: "icon", type: "IMAGE", sortOrder: 4 },
            { name: "Featured", key: "featured", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Testimonials",
        slug: "testimonials",
        description: "Client feedback and professional recommendations.",
        fields: [
            { name: "Client Name", key: "clientName", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Role", key: "role", type: "TEXT", sortOrder: 1 },
            { name: "Company", key: "company", type: "TEXT", sortOrder: 2 },
            { name: "Quote", key: "quote", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Avatar", key: "avatar", type: "IMAGE", sortOrder: 4 },
            { name: "Project", key: "project", type: "TEXT", sortOrder: 5 },
        ],
    },
    {
        name: "Education",
        slug: "education",
        description: "Academic qualifications, courses and certifications.",
        fields: [
            { name: "Institution", key: "institution", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Qualification", key: "qualification", type: "TEXT", isRequired: true, sortOrder: 1 },
            { name: "Field of Study", key: "fieldOfStudy", type: "TEXT", sortOrder: 2 },
            { name: "Grade", key: "grade", type: "TEXT", sortOrder: 3 },
            { name: "Start Date", key: "startDate", type: "DATETIME", sortOrder: 4 },
            { name: "End Date", key: "endDate", type: "DATETIME", sortOrder: 5 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 6 },
            { name: "Certificate", key: "certificate", type: "IMAGE", sortOrder: 7 },
        ],
    },
];

const webAppDefaults: DefaultContentModel[] = [
    {
        name: "Plans",
        slug: "plans",
        description: "Subscription plans, pricing and plan features.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Description", key: "description", type: "TEXT", sortOrder: 2 },
            { name: "Price", key: "price", type: "NUMBER", isRequired: true, sortOrder: 3 },
            { name: "Billing Interval", key: "billingInterval", type: "TEXT", sortOrder: 4 },
            { name: "Features", key: "features", type: "TEXT", isArray: true, sortOrder: 5 },
            { name: "Popular", key: "popular", type: "BOOLEAN", sortOrder: 6 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 7 },
        ],
    },
    {
        name: "Features",
        slug: "features",
        description: "Product capabilities and functionality.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 3 },
            { name: "Icon", key: "icon", type: "IMAGE", sortOrder: 4 },
            { name: "Available", key: "available", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "FAQs",
        slug: "faqs",
        description: "Product and account frequently asked questions.",
        fields: [
            { name: "Question", key: "question", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Answer", key: "answer", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 2 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 3 },
        ],
    },
    {
        name: "Announcements",
        slug: "announcements",
        description: "Product updates, service notices and announcements.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Message", key: "message", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Type", key: "type", type: "TEXT", sortOrder: 2 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 3 },
            { name: "Expires At", key: "expiresAt", type: "DATETIME", sortOrder: 4 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Documentation",
        slug: "documentation",
        description: "Product guides, API references and documentation pages.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 4 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 5 },
        ],
    },
    {
        name: "Changelog",
        slug: "changelog",
        description: "Version history and product release changes.",
        fields: [
            { name: "Version", key: "version", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 1 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 2 },
            { name: "Release Date", key: "releaseDate", type: "DATETIME", sortOrder: 3 },
            { name: "Change Type", key: "changeType", type: "TEXT", sortOrder: 4 },
        ],
    },
];

const mobileAppDefaults: DefaultContentModel[] = [
    {
        name: "App Versions",
        slug: "app-versions",
        description: "Published application versions and build information.",
        fields: [
            { name: "Version", key: "version", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Build Number", key: "buildNumber", type: "NUMBER", sortOrder: 1 },
            { name: "Platform", key: "platform", type: "TEXT", isRequired: true, sortOrder: 2 },
            { name: "Minimum OS Version", key: "minimumOsVersion", type: "TEXT", sortOrder: 3 },
            { name: "Release Date", key: "releaseDate", type: "DATETIME", sortOrder: 4 },
            { name: "Mandatory Update", key: "mandatoryUpdate", type: "BOOLEAN", sortOrder: 5 },
            { name: "Download URL", key: "downloadUrl", type: "TEXT", sortOrder: 6 },
        ],
    },
    {
        name: "Features",
        slug: "features",
        description: "Mobile application features and capabilities.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 1 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 2 },
            { name: "Icon", key: "icon", type: "IMAGE", sortOrder: 3 },
            { name: "Platform", key: "platform", type: "TEXT", sortOrder: 4 },
            { name: "Available", key: "available", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Release Notes",
        slug: "release-notes",
        description: "Release announcements and version-specific changes.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Version", key: "version", type: "TEXT", isRequired: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Changes", key: "changes", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Release Date", key: "releaseDate", type: "DATETIME", sortOrder: 4 },
            { name: "Platform", key: "platform", type: "TEXT", sortOrder: 5 },
        ],
    },
    {
        name: "FAQs",
        slug: "faqs",
        description: "Frequently asked questions about the mobile application.",
        fields: [
            { name: "Question", key: "question", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Answer", key: "answer", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 2 },
            { name: "Platform", key: "platform", type: "TEXT", sortOrder: 3 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 4 },
        ],
    },
    {
        name: "Help Articles",
        slug: "help-articles",
        description: "Guides and troubleshooting instructions for app users.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 4 },
            { name: "Cover Image", key: "coverImage", type: "IMAGE", sortOrder: 5 },
        ],
    },
    {
        name: "App Screenshots",
        slug: "app-screenshots",
        description: "Screenshots and visual assets for application listings.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Image", key: "image", type: "IMAGE", isRequired: true, sortOrder: 1 },
            { name: "Platform", key: "platform", type: "TEXT", sortOrder: 2 },
            { name: "Device Type", key: "deviceType", type: "TEXT", sortOrder: 3 },
            { name: "Caption", key: "caption", type: "TEXT", sortOrder: 4 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 5 },
        ],
    },
];

const internalToolDefaults: DefaultContentModel[] = [
    {
        name: "Departments",
        slug: "departments",
        description: "Organizational departments and business units.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Code", key: "code", type: "TEXT", isUnique: true, sortOrder: 1 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 2 },
            { name: "Manager", key: "manager", type: "TEXT", sortOrder: 3 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 4 },
        ],
    },
    {
        name: "Employees",
        slug: "employees",
        description: "Employee profiles and organizational information.",
        fields: [
            { name: "Employee Name", key: "employeeName", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Employee ID", key: "employeeId", type: "TEXT", isUnique: true, sortOrder: 1 },
            { name: "Email", key: "email", type: "EMAIL", isRequired: true, sortOrder: 2 },
            { name: "Job Title", key: "jobTitle", type: "TEXT", sortOrder: 3 },
            { name: "Department", key: "department", type: "TEXT", sortOrder: 4 },
            { name: "Profile Photo", key: "profilePhoto", type: "IMAGE", sortOrder: 5 },
            { name: "Joining Date", key: "joiningDate", type: "DATETIME", sortOrder: 6 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 7 },
        ],
    },
    {
        name: "Policies",
        slug: "policies",
        description: "Internal policies, rules and organizational guidelines.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 4 },
            { name: "Effective Date", key: "effectiveDate", type: "DATETIME", sortOrder: 5 },
            { name: "Review Date", key: "reviewDate", type: "DATETIME", sortOrder: 6 },
        ],
    },
    {
        name: "Announcements",
        slug: "announcements",
        description: "Internal notices and organization-wide announcements.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Message", key: "message", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Audience", key: "audience", type: "TEXT", sortOrder: 2 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 3 },
            { name: "Expires At", key: "expiresAt", type: "DATETIME", sortOrder: 4 },
            { name: "Author", key: "author", type: "TEXT", sortOrder: 5 },
        ],
    },
    {
        name: "Knowledge Base",
        slug: "knowledge-base",
        description: "Internal knowledge, guides and shared documentation.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 4 },
            { name: "Attachments", key: "attachments", type: "IMAGE", isArray: true, sortOrder: 5 },
            { name: "Updated At", key: "updatedAt", type: "DATETIME", sortOrder: 6 },
        ],
    },
    {
        name: "Procedures",
        slug: "procedures",
        description: "Standard operating procedures and repeatable workflows.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Purpose", key: "purpose", type: "TEXT", sortOrder: 2 },
            { name: "Instructions", key: "instructions", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Owner", key: "owner", type: "TEXT", sortOrder: 4 },
            { name: "Review Date", key: "reviewDate", type: "DATETIME", sortOrder: 5 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 6 },
        ],
    },
];

const otherDefaults: DefaultContentModel[] = [
    {
        name: "Pages",
        slug: "pages",
        description: "General-purpose information and content pages.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Summary", key: "summary", type: "TEXT", sortOrder: 2 },
            { name: "Content", key: "content", type: "RICH_TEXT", sortOrder: 3 },
            { name: "Featured Image", key: "featuredImage", type: "IMAGE", sortOrder: 4 },
            { name: "Published", key: "published", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
    {
        name: "Categories",
        slug: "categories",
        description: "Categories for organizing application content.",
        fields: [
            { name: "Name", key: "name", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Description", key: "description", type: "TEXT", sortOrder: 2 },
            { name: "Parent Category", key: "parentCategory", type: "TEXT", sortOrder: 3 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 4 },
        ],
    },
    {
        name: "Resources",
        slug: "resources",
        description: "Downloadable resources, references and useful links.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Description", key: "description", type: "RICH_TEXT", sortOrder: 1 },
            { name: "Resource URL", key: "resourceUrl", type: "TEXT", sortOrder: 2 },
            { name: "File", key: "file", type: "IMAGE", sortOrder: 3 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 4 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 5 },
        ],
    },
    {
        name: "Articles",
        slug: "articles",
        description: "General articles, editorial content and updates.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Slug", key: "slug", type: "TEXT", isRequired: true, isUnique: true, sortOrder: 1 },
            { name: "Excerpt", key: "excerpt", type: "TEXT", sortOrder: 2 },
            { name: "Body", key: "body", type: "RICH_TEXT", isRequired: true, sortOrder: 3 },
            { name: "Cover Image", key: "coverImage", type: "IMAGE", sortOrder: 4 },
            { name: "Author", key: "author", type: "TEXT", sortOrder: 5 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 6 },
        ],
    },
    {
        name: "FAQs",
        slug: "faqs",
        description: "Frequently asked questions and answers.",
        fields: [
            { name: "Question", key: "question", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Answer", key: "answer", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Category", key: "category", type: "TEXT", sortOrder: 2 },
            { name: "Sort Order", key: "sortOrder", type: "NUMBER", sortOrder: 3 },
        ],
    },
    {
        name: "Announcements",
        slug: "announcements",
        description: "General announcements and important updates.",
        fields: [
            { name: "Title", key: "title", type: "TEXT", isRequired: true, sortOrder: 0 },
            { name: "Message", key: "message", type: "RICH_TEXT", isRequired: true, sortOrder: 1 },
            { name: "Type", key: "type", type: "TEXT", sortOrder: 2 },
            { name: "Published At", key: "publishedAt", type: "DATETIME", sortOrder: 3 },
            { name: "Expires At", key: "expiresAt", type: "DATETIME", sortOrder: 4 },
            { name: "Active", key: "active", type: "BOOLEAN", sortOrder: 5 },
        ],
    },
];

export const DEFAULT_CONTENT_MODELS: ApplicationContentModelDefaults = {
    WEBSITE: websiteDefaults,
    PORTFOLIO: portfolioDefaults,
    WEB_APP: webAppDefaults,
    MOBILE_APP: mobileAppDefaults,
    INTERNAL_TOOL: internalToolDefaults,
    OTHER: otherDefaults,
};
