import test from "node:test";
import assert from "node:assert/strict";
import { startTestServer, postJson, uploadOneImage } from "./helpers/server-test-utils.js";
import { startWebServer } from "../Frontend/web/server.js";

test("web server serves index and proxies upload/prediction flow", async () => {
  const api = await startTestServer();
  const web = await startWebServer({
    port: 0,
    apiBaseUrl: api.baseUrl
  });

  try {
    const rootResponse = await fetch(`${web.baseUrl}/`);
    const rootHtml = await rootResponse.text();
    assert.equal(rootResponse.status, 200);
    assert.match(rootHtml, /VET PathoAI Inference Console/);

    const authResponse = await fetch(`${web.baseUrl}/api/v1/auth/me`);
    const authBody = await authResponse.json();
    assert.equal(authResponse.status, 200);
    assert.equal(authBody.data.auth_mode, "dev");

    const upload = await uploadOneImage(web.baseUrl);
    const uploadBody = await upload.json();
    assert.equal(upload.status, 201);

    const job = await postJson(web.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);
    assert.ok(jobBody.data.job_id);
  } finally {
    await web.close();
    await api.close();
  }
});
