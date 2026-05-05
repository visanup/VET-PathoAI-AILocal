const baseUrl = process.env.ENTRA_TEST_BASE_URL || "http://127.0.0.1:3001";
const token = process.env.ENTRA_TEST_BEARER_TOKEN || "";

if (!token) {
  throw new Error("ENTRA_TEST_BEARER_TOKEN is required");
}

const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
  headers: {
    Authorization: `Bearer ${token}`
  }
});

const body = await response.text();
console.log(body);

if (!response.ok) {
  process.exitCode = 1;
}
