import { prisma } from "@/lib/db";
import { signToken } from "@/lib/jwt";

async function main() {
  console.log("=== PR ENDPOINT RBAC & AUDIT VERIFICATION ===");

  // 1. Fetch test issue
  const issue = await prisma.issue.findFirst();
  if (!issue) {
    console.error("❌ No issue found in database.");
    process.exit(1);
  }

  await prisma.issue.update({
    where: { id: issue.id },
    data: {
      rootCause: "Null check missing in PaymentController.ts line 42",
      suggestedFixes: "Add null check: if (!paymentToken) return false;"
    }
  });

  const devUser = await prisma.user.findUnique({ where: { email: "dev@opspulse.io" } });
  const adminUser = await prisma.user.findUnique({ where: { email: "admin@opspulse.io" } });

  if (!devUser || !adminUser) {
    console.error("❌ Test users missing");
    process.exit(1);
  }

  // 2. Generate valid JWT tokens using signToken with matching secret
  const devToken = signToken({ userId: devUser.id, role: "DEVELOPER", email: devUser.email });
  const adminToken = signToken({ userId: adminUser.id, role: "ADMIN", email: adminUser.email });

  const endpointUrl = `http://localhost:3000/api/issues/${issue.id}/create-pr`;

  // 3. Call with DEVELOPER Bearer Token (Expecting HTTP 403 Forbidden)
  console.log("\n1. Calling POST /api/issues/[id]/create-pr as DEVELOPER (dev@opspulse.io)...");
  const devRes = await fetch(endpointUrl, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${devToken}`,
      "Content-Type": "application/json"
    }
  });

  const devData = await devRes.json();
  console.log(`  ➔ Response Status: ${devRes.status}`);
  console.log(`  ➔ Response Body:`, JSON.stringify(devData, null, 2));

  if (devRes.status === 403 && devData.error?.includes("Forbidden")) {
    console.log("  ✅ SUCCESS: DEVELOPER role strictly blocked with HTTP 403 Forbidden!");
  } else {
    console.error("  ❌ FAILURE: DEVELOPER role was not blocked!");
  }

  // 4. Call with ADMIN Bearer Token (Expecting HTTP 200 OK)
  console.log("\n2. Calling POST /api/issues/[id]/create-pr as ADMIN (admin@opspulse.io)...");
  const adminRes = await fetch(endpointUrl, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${adminToken}`,
      "Content-Type": "application/json"
    }
  });

  const adminData = await adminRes.json();
  console.log(`  ➔ Response Status: ${adminRes.status}`);
  console.log(`  ➔ Response Body:`, JSON.stringify(adminData, null, 2));

  if (adminRes.status === 200 && adminData.humanReviewRequired === true && adminData.autoMerge === false) {
    console.log("  ✅ SUCCESS: ADMIN role permitted with humanReviewRequired=true and autoMerge=false!");
  } else {
    console.error("  ❌ FAILURE: ADMIN PR creation failed or autoMerge rules violated!");
  }
}

main().catch(console.error);
