async function testRateLimits() {
  console.log("=== RATE LIMIT VERIFICATION TEST ===");

  // 1. Test /api/ingest rate limiting
  console.log("\n1. Testing /api/ingest rate limiting (Sending 35 rapid requests)...");
  let ingest429Triggered = false;
  let lastStatus = 0;
  
  for (let i = 1; i <= 35; i++) {
    const res = await fetch("http://localhost:3000/api/ingest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer opspulse_sk_demo_key_12345"
      },
      body: JSON.stringify({
        message: `Rapid test request #${i}`,
        severity: "LOW"
      })
    });

    lastStatus = res.status;
    const limit = res.headers.get("x-ratelimit-limit");
    const remaining = res.headers.get("x-ratelimit-remaining");

    if (res.status === 429) {
      ingest429Triggered = true;
      console.log(`  ➔ Request #${i}: Status 429 Rate Limit Exceeded (Limit: ${limit}, Remaining: ${remaining})`);
      break;
    } else {
      console.log(`  ➔ Request #${i}: Status ${res.status} (Remaining: ${remaining})`);
    }
  }

  // 2. Test /api/auth/login rate limiting
  console.log("\n2. Testing /api/auth/login rate limiting (Sending 7 rapid invalid login attempts)...");
  let login429Triggered = false;
  
  for (let i = 1; i <= 7; i++) {
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "bruteforce_test@opspulse.io",
        password: "WrongPassword123!"
      })
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      login429Triggered = true;
      console.log(`  ➔ Attempt #${i}: Status 429 Lockout Triggered (${data.error})`);
      break;
    } else {
      console.log(`  ➔ Attempt #${i}: Status ${res.status} (${data.error})`);
    }
  }

  console.log("\n=== VERIFICATION RESULTS ===");
  console.log(`- /api/ingest Rate Limit Triggered: ${ingest429Triggered ? "✅ YES (HTTP 429)" : "❌ NO"}`);
  console.log(`- /api/auth/login Lockout Triggered: ${login429Triggered ? "✅ YES (HTTP 429)" : "❌ NO"}`);
}

testRateLimits().catch(console.error);
