$source = Join-Path $PSScriptRoot '..\ccna-companion\app\src\main\assets'
$destination = Join-Path $PSScriptRoot 'dist'
$names = @('topics.js','videos.js','practice.js','flashcards.js','v2_flashcards.js','mock.js','mock_scenarios.js','mock_variants.js','app.js','style.css')
foreach ($name in $names) {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination (Join-Path $destination $name) -Force
}
Write-Output "Copied $($names.Count) shared app assets to $destination"
