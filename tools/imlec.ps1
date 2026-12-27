# Kurulu uygulamayla gerçek imleç denemesi (yalnızca GitHub'daki geçici Windows'ta): ok gizleniyor mu, pati tıklanan yerde mi, uygulama zorla kapanınca ok dönüyor mu
param($exe, $out)
$ErrorActionPreference = 'Stop'
Add-Type -A System.Windows.Forms, System.Drawing
Add-Type 'using System; using System.Runtime.InteropServices; public class U { [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a, uint b, IntPtr p, uint f); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, IntPtr e); [DllImport("user32.dll")] public static extern IntPtr LoadCursor(IntPtr h, int id); [DllImport("user32.dll")] public static extern bool DrawIconEx(IntPtr dc, int x, int y, IntPtr i, int w, int h, uint s, IntPtr b, uint f); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, IntPtr e); }'
function Pixels { $b = [Drawing.Bitmap]::new(32, 32); $g = [Drawing.Graphics]::FromImage($b); $g.Clear([Drawing.Color]::Magenta); $dc = $g.GetHdc(); [void][U]::DrawIconEx($dc, 0, 0, [U]::LoadCursor([IntPtr]::Zero, 32512), 32, 32, 0, [IntPtr]::Zero, 3); $g.ReleaseHdc($dc); $n = 0; for ($x = 0; $x -lt 32; $x++) { for ($y = 0; $y -lt 32; $y++) { $p = $b.GetPixel($x, $y); if ($p.R -ne 255 -or $p.G -ne 0 -or $p.B -ne 255) { $n++ } } }; $n }
function Shot($n) { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = [Drawing.Bitmap]::new($b.Width, $b.Height); [Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size); $i.Save("$out\$n.png") }
function Glide($x0, $y0, $x1, $y1, $ms) { $n = [int]($ms / 15); for ($i = 1; $i -le $n; $i++) { [void][U]::SetCursorPos($x0 + ($x1 - $x0) * $i / $n, $y0 + ($y1 - $y0) * $i / $n); Start-Sleep -Milliseconds 15 } }
$bad = 0; function Ok($n, $v, $x) { if ($v) { "TAMAM $n $x" } else { $script:bad++; "HATA $n $x" } }
function Main { Get-CimInstance Win32_Process -Filter "Name='Karpati.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' -and $_.CommandLine -notmatch 'bekci' } }
"önceki adımda bütün süreçler birden öldürüldükten sonra ok: $(Pixels)"; [void][U]::SystemParametersInfo(0x57, 0, [IntPtr]::Zero, 0); Start-Sleep 1
Ok 'başta ok var' ((Pixels) -gt 0) (Pixels)
[void][U]::SetCursorPos(200, 300); Start-Process $exe; Start-Sleep 12; Glide 200 300 160 420 400; Start-Sleep 2
Ok 'ok gizlendi' ((Pixels) -eq 0) (Pixels); Shot 'imlec-1-bekle'
[U]::mouse_event(2, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 500; Shot 'imlec-2-tik'
Glide 160 420 420 520 700; Shot 'imlec-3-surukle'; [U]::mouse_event(4, 0, 0, 0, [IntPtr]::Zero); Start-Sleep 1
[U]::keybd_event(0xAF, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 60; [U]::keybd_event(0xAF, 0, 2, [IntPtr]::Zero); Start-Sleep -Milliseconds 350; Shot 'imlec-4-ses'
$b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; [void][U]::SetCursorPos(300, $b.Height - 8); Start-Sleep 1; Ok 'görev çubuğunda ok var' ((Pixels) -gt 0) (Pixels)
[void][U]::SetCursorPos(300, 400); Start-Sleep 1; Ok 'yeniden gizlendi' ((Pixels) -eq 0) (Pixels)
Main | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Start-Sleep 3; Ok 'zorla kapanınca ok geri geldi' ((Pixels) -gt 0) (Pixels)
Start-Sleep 1; "kalan süreç: $(@(Get-Process Karpati -ErrorAction SilentlyContinue).Count)"; Get-Process Karpati -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1
if ($bad) { throw "$bad deneme başarısız" }
