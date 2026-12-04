# Exports every visible slide of a PowerPoint file to PNG images using the installed PowerPoint.
param([Parameter(Mandatory=$true)][string]$In, [Parameter(Mandatory=$true)][string]$Out)
$ErrorActionPreference = 'Stop'
$app = $null; $pres = $null
try {
  $app = New-Object -ComObject PowerPoint.Application
  # Open(FileName, ReadOnly, Untitled, WithWindow)
  $pres = $app.Presentations.Open($In, -1, 0, 0)
  $w = $pres.PageSetup.SlideWidth; $h = $pres.PageSetup.SlideHeight
  $W = 1920; $H = [int][Math]::Round(1920 * $h / $w)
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
