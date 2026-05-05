$pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF9sAAAAASUVORK5CYII="
$workspace = (Resolve-Path ".").Path
$testFile = Join-Path $workspace "var\smoke-test.png"

[IO.Directory]::CreateDirectory((Split-Path $testFile)) | Out-Null
[IO.File]::WriteAllBytes($testFile, [Convert]::FromBase64String($pngBase64))

$uploadJson = & curl.exe -s -X POST -F "files[]=@$testFile;type=image/png" http://127.0.0.1:3000/api/v1/uploads
$upload = $uploadJson | ConvertFrom-Json
$batchId = $upload.data.upload_batch_id

$jobPayload = @{
  upload_batch_id = $batchId
  model_key = "histopath-v1"
} | ConvertTo-Json -Compress

$jobPayloadFile = Join-Path $workspace "var\smoke-job.json"
[IO.File]::WriteAllText($jobPayloadFile, $jobPayload)

$jobJson = & curl.exe -s -X POST -H "Content-Type: application/json" --data-binary "@$jobPayloadFile" http://127.0.0.1:3000/api/v1/predictions/jobs
$job = $jobJson | ConvertFrom-Json
$jobId = $job.data.job_id

$status = $null
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  $status = Invoke-RestMethod -Uri ("http://127.0.0.1:3000/api/v1/predictions/jobs/{0}" -f $jobId) -Method Get
  if ($status.data.status -in @("completed", "failed")) {
    break
  }
}

$results = Invoke-RestMethod -Uri ("http://127.0.0.1:3000/api/v1/predictions/jobs/{0}/results" -f $jobId) -Method Get
$firstResult = $results.data.results[0]

[pscustomobject]@{
  upload_batch_id        = $batchId
  job_id                 = $jobId
  status                 = $status.data.status
  total_images           = $status.data.total_images
  completed_images       = $status.data.completed_images
  results_count          = $results.data.results.Count
  first_result_status    = $firstResult.status
  first_prediction_label = $firstResult.prediction_label
  first_confidence       = $firstResult.confidence
} | ConvertTo-Json -Depth 4
