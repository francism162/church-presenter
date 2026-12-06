# Converts a PowerPoint file with the installed PowerPoint.
# Best quality: save it as a PDF (Praisenter then draws each page sharply at projector size).
# Backup: export every visible slide to PNG pictures at the slide's own shape.
param([Parameter(Mandatory=$true)][string]$In, [Parameter(Mandatory=$true)][string]$Out)
$ErrorActionPreference = 'Stop'
$app = $null; $pres = $null
try {
  $app = New-Object -ComObject PowerPoint.Application
  # Open(FileName, ReadOnly, Untitled, WithWindow)
  $pres = $app.Presentations.Open($In, -1, 0, 0)
  $pdf = Join-Path $Out 'slides.pdf'
  try {
    # 32 = ppSaveAsPDF (hidden slides are left out)
    $pres.SaveAs($pdf, 32)
    if (Test-Path $pdf) { Write-Output 'PDF'; return }
  } catch { }
  [double]$w = $pres.PageSetup.SlideWidth; [double]$h = $pres.PageSetup.SlideHeight
  $W = 2560; $H = [int][Math]::Round($W * $h / $w)
  $i = 1
  foreach ($s in $pres.Slides) {
    if ($s.SlideShowTransition.Hidden -ne -1) {
      $s.Export((Join-Path $Out ('slide-{0:D3}.png' -f $i)), 'PNG', $W, $H)
      $i++
    }
  }
  Write-Output "OK $($i - 1)"
} finally {
  if ($pres) { $pres.Close() }
  if ($app -and $app.Presentations.Count -eq 0) { $app.Quit() }
}
