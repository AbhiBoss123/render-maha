$ErrorActionPreference = "Continue"
$repoDir = (Get-Location).Path
$outDir = Join-Path $repoDir "renders"
$workflowFile = "render.yml"
$artifactName = "brain-100-percent-video"
$outputFile = "brain-100-percent.mp4"
$watchTargets = @("web", "render.mjs", "script.txt", "timing.py", "mix.py")

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Get-WatchStamp {
  $latest = [DateTime]::MinValue
  foreach ($target in $watchTargets) {
    $full = Join-Path $repoDir $target
    if (-not (Test-Path $full)) { continue }
    $item = Get-Item $full
    if ($item.PSIsContainer) {
      $newest = Get-ChildItem -Path $full -Recurse -File | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
      if ($newest -and $newest.LastWriteTimeUtc -gt $latest) { $latest = $newest.LastWriteTimeUtc }
    } elseif ($item.LastWriteTimeUtc -gt $latest) {
      $latest = $item.LastWriteTimeUtc
    }
  }
  return $latest
}

function Invoke-RenderCycle {
  Start-Sleep -Seconds 2
  node --check (Join-Path $repoDir "render.mjs")
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[skip] render.mjs failed syntax check." -ForegroundColor Yellow
    return
  }

  $status = git status --porcelain -- $watchTargets
  if (-not $status) { return }

  git add -- $watchTargets
  git commit -m "auto: render updated scene"
  if ($LASTEXITCODE -ne 0) { return }

  git push origin main
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[error] git push failed." -ForegroundColor Red
    return
  }

  $sha = (git rev-parse HEAD).Trim()
  Write-Host "[queued] Waiting for GitHub Actions run for $sha..." -ForegroundColor Cyan

  $runId = $null
  for ($i = 0; $i -lt 24; $i++) {
    Start-Sleep -Seconds 5
    $json = gh run list --workflow $workflowFile --limit 5 --json databaseId,headSha | ConvertFrom-Json
    $match = $json | Where-Object { $_.headSha -eq $sha } | Select-Object -First 1
    if ($match) {
      $runId = $match.databaseId
      break
    }
  }

  if (-not $runId) {
    Write-Host "[warn] Could not find run ID for $sha yet. Check the Actions tab." -ForegroundColor Yellow
    return
  }

  Write-Host "[running] Watching run #$runId..." -ForegroundColor Cyan
  gh run watch $runId --exit-status
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[failed] Run #$runId failed. Inspect with: gh run view $runId --log-failed" -ForegroundColor Red
    return
  }

  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $tempDir = Join-Path $outDir "tmp-$stamp"
  New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

  gh run download $runId --name $artifactName --dir $tempDir
  $downloaded = Get-ChildItem -Path $tempDir -Recurse -Filter $outputFile | Select-Object -First 1
  if ($downloaded) {
    $dest = Join-Path $outDir "$stamp-$outputFile"
    Move-Item -Force $downloaded.FullName $dest
    Remove-Item -Recurse -Force $tempDir
    Write-Host "[done] Saved video to $dest" -ForegroundColor Green
  } else {
    Write-Host "[warn] Downloaded artifact to $tempDir (did not match $outputFile)." -ForegroundColor Yellow
  }
}

$lastWrite = Get-WatchStamp
Write-Host "Watching web/, render.mjs, script.txt -> GitHub Actions -> $outDir (0 tokens). Ctrl+C to stop."

while ($true) {
  Start-Sleep -Seconds 3
  $currentWrite = Get-WatchStamp
  if ($currentWrite -gt $lastWrite) {
    $lastWrite = $currentWrite
    Invoke-RenderCycle
  }
}
