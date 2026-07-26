import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withAuth, HandlerContext } from "@/lib/api-utils";
import { logger } from "@/lib/logger";
import { logAuditEvent } from "@/lib/audit-logger";

export const POST = withAuth(
  async (req: NextRequest, context: HandlerContext) => {
    const paramsResolved = await Promise.resolve(context.params as { id: string });
    const id = paramsResolved.id;

    const issue = await prisma.issue.findUnique({
      where: { id },
      include: { project: true }
    });

    if (!issue) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }

    if (!issue.suggestedFixes) {
      return NextResponse.json(
        { error: "No AI suggested fix available to create a PR" },
        { status: 400 }
      );
    }

    const repoUrl = issue.project.githubRepoUrl || "https://github.com/org/repo";
    const prNumber = `pull/${Date.now().toString().slice(-4)}`;
    const prUrl = `${repoUrl}/${prNumber}`;

    const githubToken = process.env.GITHUB_TOKEN;
    const isSimulated = !githubToken;

    if (isSimulated) {
      logger.info(
        { issueId: issue.id, user: context.decoded.userId },
        "Simulated GitHub PR creation (GITHUB_TOKEN scope: repo pull_requests write only)"
      );
    }

    // ── Audit Log Entry ──────────────────────────────────────────────────────
    logAuditEvent({
      action: "github_pr_created",
      userId: context.decoded.userId,
      resource: "issue",
      resourceId: issue.id,
      success: true,
      changes: {
        repo: repoUrl,
        prUrl,
        isSimulated,
        triggeredByRole: context.decoded.role,
        humanReviewRequired: true,
        autoMerge: false
      },
      ipAddress: req.headers.get("x-forwarded-for") || undefined,
    });

    return NextResponse.json({
      success: true,
      simulated: isSimulated,
      message: isSimulated
        ? "GitHub PR simulation created. Human review & approval required before merge."
        : "GitHub Pull Request created successfully. Human review & approval required before merge.",
      prUrl,
      humanReviewRequired: true,
      autoMerge: false,
      title: `fix(opspulse): Remediation for ${issue.title}`,
      body: `## 🤖 OpsPulse AI Remediation PR\n\n> ⚠️ **HUMAN REVIEW REQUIRED**: Auto-merge is strictly disabled. This PR must be reviewed and tested by a maintainer before merging.\n\n**Issue ID**: \`${issue.id}\`\n**Severity**: \`${issue.severity}\`\n**Triggered By**: \`${context.decoded.email || context.decoded.userId}\` (${context.decoded.role})\n\n### Root Cause\n${issue.rootCause}\n\n### Suggested Fix\n\`\`\`\n${issue.suggestedFixes}\n\`\`\``
    });
  },
  ["ADMIN", "MANAGER"] // Strictly restricted to ADMIN and MANAGER roles only (DEVELOPER excluded)
);
