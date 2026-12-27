#!/bin/bash
# Bismillah
#
# winpc-window.sh - v7
# Opens a program with a real window on winpc (the Windows computer of the user, `ssh winpc`) in the session of the
# user, and brings back a picture of only that window and a short log (the window, its place, the middle of the
# screen, whether its browser left a window behind). WHY: a program started over SSH has no desktop, so a real window
# (an Edge app window, later WebView2) can only be seen through a scheduled task in the session of the user.
#
# Usage (from the root of the repository; the program must close itself, Ex: after(8000) { close }):
#   _ai-tools/winpc-window.sh --title "probe" --out <scratchpad>/window.png \
#       --dir 'C:\Users\Gaming\claude\ozdenui-ruby' --exe 'C:\Ruby40-x64\bin\ruby.exe' --args '-Ilib examples\counter.rb'
#   --title   a part of the title of the window to find (the program sets it)
#   --wait    seconds after the window is found, before the picture (default 2.5)
#   --until-drawn  seconds the window may stay empty (one color): the picture is taken --wait seconds after something is
#             seen in it, and the log says how long the person looked at an empty window ("drawn: ..." or "NOT DRAWN").
#             WHY: a page of WebView2 is drawn seconds after its window; a picture at a fixed time was white now and then.
#   --exit-wait  seconds after the picture that the program has to close itself before it is stopped (default 30;
#             a check that plays a window for a minute: --exit-wait 120). What it printed comes back at the end.
#   --env     NAME=value for the program (more than one: --env twice)
#   --keys    keys typed into the window before the picture (SendKeys: {ENTER}, {TAB}, ^a = Ctrl+A; + ^ % ~ ( ) { }
#             are special: {+}). --keys-after: after the picture (Ex: {ENTER} that closes a dialog).
#   --no-hide the program is started as it is, not hidden: a program whose own window is the window (WebView2 of
#             OzdenUI for Go). WHY: a hidden start hides the first window of the program too; it is there so the
#             console of a script (ruby.exe) does not show. Build such a program with -ldflags -H=windowsgui.
#   --force   opens the window also when no screen is free. Without it the tool then starts nothing and ends with exit
#             code 3.
# The screen: someone may be at winpc, with a game on the first screen or a film on the second one. The tool looks at
# every screen and takes a free one: first an empty one (its desktop is seen), then one the person does not work on;
# never one that a full-screen program covers. While there is such a program anywhere, the window does not take the
# keyboard from it (with --keys it must). The program gets the free screen as WINPC_SCREEN=left,top,width,height and,
# when it must not take the keyboard, WINPC_QUIET=1: one that opens there itself is never seen on the other screen
# (Ozden Files: main.rs); every other one is moved there as soon as its window is found.
# Several sessions may use it at once: every run has its own folder and its own task there.
# Before a picture of a browser window: say so to the user (a window opens on the screen of winpc for a few seconds).
# The picture holds only the window, never the whole screen. Nothing is left on winpc: the task is removed.
# Another window in front of it at that moment: the screen is not copied (it would show the windows of the person at
# winpc), the window is asked to draw itself into the picture ("picture: drawn by the window itself"). No picture when it
# is gone or draws nothing (the log says so).
#
# Started Date: November 2026
# Webpage: https://bug7a.github.io/js-components/
#
# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
# Licensed under the Apache License, Version 2.0
# SPDX-License-Identifier: Apache-2.0

set -e
TITLE=""; OUT=""; DIR=""; EXE=""; ARGS=""; WAIT="2.5"; EXIT_WAIT="30"; ENVS=""; HIDE="1"; KEYS=""; KEYS_AFTER=""; FORCE="0"; UNTIL_DRAWN="0"
while [ $# -gt 0 ]; do
    case "$1" in
        --title) TITLE="$2"; shift 2 ;;
        --out) OUT="$2"; shift 2 ;;
        --dir) DIR="$2"; shift 2 ;;
        --exe) EXE="$2"; shift 2 ;;
        --args) ARGS="$2"; shift 2 ;;
        --wait) WAIT="$2"; shift 2 ;;
        --exit-wait) EXIT_WAIT="$2"; shift 2 ;;
        --until-drawn) UNTIL_DRAWN="$2"; shift 2 ;;
        --env) ENVS="$ENVS$2"$'\n'; shift 2 ;;
        --no-hide) HIDE="0"; shift ;;
        --keys) KEYS="$2"; shift 2 ;;
        --keys-after) KEYS_AFTER="$2"; shift 2 ;;
        --force) FORCE="1"; shift ;;
        *) echo "unknown option: $1 (see the top of $0)" >&2; exit 2 ;;
    esac
done
if [ -z "$TITLE" ] || [ -z "$OUT" ] || [ -z "$DIR" ] || [ -z "$EXE" ]; then
    echo "needs --title, --out, --dir and --exe (see the top of $0)" >&2
    exit 2
fi

# Seconds the Mac waits for the end: 20 to find the window, the three waits, a margin
LIMIT=$(awk -v w="$WAIT" -v e="$EXIT_WAIT" -v d="$UNTIL_DRAWN" 'BEGIN { printf "%d", 20 + d + w + e + 30 }')
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
# WHY a name for each run: two sessions at once shared one folder and one task, and one got the picture and the texts of
# the program of the other
RUN="$(date +%H%M%S)-$$"
REMOTE="claude\\winpc-window-$RUN"
TASK="ClaudeWindow-$RUN"

# The settings of this run, read by the script on winpc
{
    echo "title=$TITLE"; echo "dir=$DIR"; echo "exe=$EXE"; echo "args=$ARGS"; echo "wait=$WAIT"; echo "exitwait=$EXIT_WAIT"; echo "untildrawn=$UNTIL_DRAWN"; echo "hide=$HIDE"; echo "keys=$KEYS"; echo "keysafter=$KEYS_AFTER"; echo "force=$FORCE"
    printf '%s' "$ENVS" | sed '/^$/d; s/^/env=/'
} > "$WORK/settings.txt"

cat > "$WORK/window.ps1" <<'PS1'
# Bismillah
# Runs in the session of the user (a scheduled task): starts the program, takes a picture of its window only.
$ErrorActionPreference = "Continue"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = "$here\window.log"
"start $(Get-Date -Format o)" | Out-File $log -Encoding utf8
$settings = @{}; $envs = @()
Get-Content "$here\settings.txt" -Encoding utf8 | ForEach-Object {
    $name, $value = $_ -split "=", 2
    if ($name -eq "env") { $envs += $value } else { $settings[$name] = $value }
}
foreach ($pair in $envs) { $n, $v = $pair -split "=", 2; Set-Item -Path "env:$n" -Value $v }
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @"
using System; using System.Runtime.InteropServices;
public class WinpcWindow { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Box r);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr p);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint how);
 [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int t, uint how);
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int how);
 [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
 // To the front of the other windows and back to an ordinary one (-1, -2: topmost, not topmost), without the keyboard
 // (0x13: its place, its size and the active window stay)
 public static void Raise(IntPtr h) { SetWindowPos(h, new IntPtr(-1), 0, 0, 0, 0, 0x13); SetWindowPos(h, new IntPtr(-2), 0, 0, 0, 0, 0x13); }
 // (a maximized window belongs to its screen: 4 restores it first, without the keyboard; 0x15: its size and its order stay)
 public static void MoveTo(IntPtr h, int x, int y) { if (IsZoomed(h)) ShowWindow(h, 4); SetWindowPos(h, IntPtr.Zero, x, y, 0, 0, 0x15); }
 public struct Place { public int X, Y; }
 [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Place p);
 [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint kind);
 // The whole window (2: the root) seen at a point of the screen
 public static IntPtr SeenAt(int x, int y) { return GetAncestor(WindowFromPoint(new Place { X = x, Y = y }), 2); }
 [DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int state);
 delegate bool EnumProc(IntPtr h, IntPtr p);
 public static IntPtr Found; public static string FoundTitle;
 // WHY every window and not the main window of a process: a dialog of a program is not the main window of its process
 public static int Find(string part) { Found = IntPtr.Zero; int count = 0; EnumWindows((h, p) => {
   if (!IsWindowVisible(h)) return true; var text = new System.Text.StringBuilder(512); GetWindowText(h, text, 512);
   if (text.ToString().Contains(part)) { count++; if (Found == IntPtr.Zero) { Found = h; FoundTitle = text.ToString(); } } return true; }, IntPtr.Zero); return count; }
 [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
 // WHY the class: Windows Terminal is one process with many windows, so a count of processes misses a new console
 public static int Consoles() { int count = 0; EnumWindows((h, p) => { if (!IsWindowVisible(h)) return true;
   var name = new System.Text.StringBuilder(256); GetClassName(h, name, 256); var c = name.ToString();
   if (c == "ConsoleWindowClass" || c == "CASCADIA_HOSTING_WINDOW_CLASS") count++; return true; }, IntPtr.Zero); return count; }
 public static string ClassOf(IntPtr h) { var name = new System.Text.StringBuilder(256); GetClassName(h, name, 256); return name.ToString(); }
 public struct Box { public int Left, Top, Right, Bottom; } }
"@
[WinpcWindow]::SetProcessDPIAware() | Out-Null
# WHY: a window opened over a game, a presentation or a film takes the screen from the person at it. A screen is taken
# when the window seen in its middle covers all of it (a maximized window leaves the taskbar).
$front = [WinpcWindow]::GetForegroundWindow()
$frontScreen = [System.Windows.Forms.Screen]::FromHandle($front).DeviceName
$screens = foreach ($screen in [System.Windows.Forms.Screen]::AllScreens) {
    $area = $screen.Bounds
    $seen = [WinpcWindow]::SeenAt([int]($area.Left + $area.Width / 2), [int]($area.Top + $area.Height / 2))
    $box = New-Object WinpcWindow+Box; [WinpcWindow]::GetWindowRect($seen, [ref]$box) | Out-Null
    $isEmpty = $seen -eq [IntPtr]::Zero -or ([WinpcWindow]::ClassOf($seen)) -in "Progman", "WorkerW"
    $isTaken = (-not $isEmpty) -and $box.Left -le $area.Left -and $box.Top -le $area.Top -and $box.Right -ge $area.Right -and $box.Bottom -ge $area.Bottom
    $rank = if ($isTaken) { 3 } elseif ($isEmpty) { 0 } elseif ($screen.DeviceName -eq $frontScreen) { 2 } else { 1 }
    $seenId = [uint32]0; [WinpcWindow]::GetWindowThreadProcessId($seen, [ref]$seenId) | Out-Null
    # WHY no title of that window: it can name what the person is doing
    $name = if ($isEmpty) { "empty" } else { (Get-Process -Id $seenId -ErrorAction SilentlyContinue).ProcessName }
    "screen $($screen.DeviceName) $($area.Left),$($area.Top) $($area.Width) x $($area.Height)$(if ($screen.Primary) { ', the first one' }): $name$(if ($isTaken) { ' in full screen' })" | Out-File $log -Append -Encoding utf8
    [pscustomobject]@{ Screen = $screen; Rank = $rank; Order = [int](-not $screen.Primary) }
}
$free = ($screens | Sort-Object Rank, Order | Select-Object -First 1)
$isQuiet = @($screens | Where-Object { $_.Rank -eq 3 }).Count -gt 0 -and -not ($settings.keys -or $settings.keysafter)
if ($free.Rank -eq 3 -and $settings.force -ne "1") {
    "busy: a full-screen program is on every screen of winpc; nothing was started (--force starts it anyway)" | Out-File $log -Append -Encoding utf8
    "done" | Out-File $log -Append -Encoding utf8
    exit
}
$room = $free.Screen.WorkingArea
"the window opens on $($free.Screen.DeviceName)$(if ($isQuiet) { ', without the keyboard' })" | Out-File $log -Append -Encoding utf8
$env:WINPC_SCREEN = "$($room.Left),$($room.Top),$($room.Width),$($room.Height)"
if ($isQuiet) { $env:WINPC_QUIET = "1" }
$startArgs = @{ FilePath = $settings.exe; WorkingDirectory = $settings.dir; PassThru = $true; WindowStyle = "Hidden";
    RedirectStandardOutput = "$here\out.txt"; RedirectStandardError = "$here\err.txt" }
if ($settings.args) { $startArgs.ArgumentList = $settings.args }
# WHY NoNewWindow: a console program (a debug build) shares the console of this script, which has no window, instead
# of a terminal window of its own; a program with a window of its own does not change
if ($settings.hide -eq "0") { $startArgs.Remove("WindowStyle"); $startArgs.NoNewWindow = $true }
$consoleQuery = { [WinpcWindow]::Consoles() }
$consolesBefore = & $consoleQuery  # WHY: a console that was on the screen before (0: this script shows none)
"consoles on the screen before the program: $consolesBefore" | Out-File $log -Append -Encoding utf8
$sinceStart = [Diagnostics.Stopwatch]::StartNew()
$program = Start-Process @startArgs
$handle = [IntPtr]::Zero
for ($i = 0; $i -lt 200 -and $handle -eq [IntPtr]::Zero; $i++) {
    Start-Sleep -Milliseconds 100
    if ([WinpcWindow]::Find($settings.title) -gt 0) { $handle = [WinpcWindow]::Found }
}
if ($handle -eq [IntPtr]::Zero) { "no window with the title '$($settings.title)' in 20 s" | Out-File $log -Append -Encoding utf8 } else {
    $ownerId = [uint32]0; [WinpcWindow]::GetWindowThreadProcessId($handle, [ref]$ownerId) | Out-Null
    "window: $((Get-Process -Id $ownerId).ProcessName) '$([WinpcWindow]::FoundTitle)' after $($i * 100) ms" | Out-File $log -Append -Encoding utf8
    if ([System.Windows.Forms.Screen]::FromHandle($handle).DeviceName -ne $free.Screen.DeviceName) {
        [WinpcWindow]::MoveTo($handle, $room.Left + 40, $room.Top + 40)
        "moved to the free screen" | Out-File $log -Append -Encoding utf8
    }
    if ($isQuiet -and $front -ne [IntPtr]::Zero -and [WinpcWindow]::GetForegroundWindow() -eq $handle) {
        "the keyboard was given back: $([WinpcWindow]::SetForegroundWindow($front))" | Out-File $log -Append -Encoding utf8
    }
    if ([double]$settings.untildrawn -gt 0) {
        # Whether the window shows more than its ground: the colors at 400 points of it (its edge and the taskbar left out)
        $isDrawn = {
            $r = New-Object WinpcWindow+Box; [WinpcWindow]::GetWindowRect($handle, [ref]$r) | Out-Null
            $w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
            if ($w -lt 100 -or $h -lt 100 -or [WinpcWindow]::SeenAt([int]($r.Left + $w / 2), [int]($r.Top + $h / 2)) -ne $handle) { return $false }
            $seen = New-Object System.Drawing.Bitmap $w, $h
            $pen = [System.Drawing.Graphics]::FromImage($seen); $pen.CopyFromScreen($r.Left, $r.Top, 0, 0, $seen.Size)
            $colors = @{}
            for ($row = 0; $row -lt 20; $row++) { for ($column = 0; $column -lt 20; $column++) {
                $colors[$seen.GetPixel([int]($w * (0.03 + 0.047 * $column)), [int]($h * (0.03 + 0.047 * $row))).ToArgb()] = 1
            } }
            $pen.Dispose(); $seen.Dispose()
            return $colors.Count -gt 2
        }
        $foundAt = $sinceStart.ElapsedMilliseconds; $drawnAt = -1
        # WHY it must stay for half a second: a window that was just made still shows what is behind it
        while ([WinpcWindow]::IsWindow($handle)) {
            $now = $sinceStart.ElapsedMilliseconds
            if (-not (& $isDrawn)) { $drawnAt = -1 } elseif ($drawnAt -lt 0) { $drawnAt = $now } elseif ($now - $drawnAt -gt 500) { break }
            if ($now - $foundAt -gt [double]$settings.untildrawn * 1000) { $drawnAt = -1; break }
            Start-Sleep -Milliseconds 30
        }
        $(if ($drawnAt -ge 0) { "drawn: $drawnAt ms after the start, $($drawnAt - $foundAt) ms after its window" } else { "NOT DRAWN in $($settings.untildrawn) s (or another window was in front of it)" }) | Out-File $log -Append -Encoding utf8
    }
    Start-Sleep -Milliseconds ([int]([double]$settings.wait * 1000))
    if ($isQuiet) { [WinpcWindow]::Raise($handle) } else { [WinpcWindow]::SetForegroundWindow($handle) | Out-Null }
    Start-Sleep -Milliseconds 400
    # WHY only in front: Windows may refuse it, and the keys would go to the program of the person
    if ($settings.keys -and [WinpcWindow]::GetForegroundWindow() -eq $handle) { [System.Windows.Forms.SendKeys]::SendWait($settings.keys); Start-Sleep -Milliseconds 800; "keys sent" | Out-File $log -Append -Encoding utf8 }
    elseif ($settings.keys) { "KEYS NOT SENT: the window is not in front" | Out-File $log -Append -Encoding utf8 }
    $r = New-Object WinpcWindow+Box
    [WinpcWindow]::GetWindowRect($handle, [ref]$r) | Out-Null
    # (a maximized window reaches a few px over its screen, into the next one)
    $edge = [System.Windows.Forms.Screen]::FromHandle($handle).Bounds
    $r.Left = [Math]::Max($r.Left, $edge.Left); $r.Top = [Math]::Max($r.Top, $edge.Top)
    $r.Right = [Math]::Min($r.Right, $edge.Right); $r.Bottom = [Math]::Min($r.Bottom, $edge.Bottom)
    $w = $r.Right - $r.Left; $h = $r.Bottom - $r.Top
    $area = [System.Windows.Forms.Screen]::FromHandle($handle).WorkingArea
    "place: $($r.Left),$($r.Top), size $w x $h; its middle $($r.Left + $w / 2),$($r.Top + $h / 2); the middle of its screen $($area.Left + $area.Width / 2),$($area.Top + $area.Height / 2)" | Out-File $log -Append -Encoding utf8
    # WHY: the copy is of the screen, not of the window: a window that closed (its program ended early) or that
    #      Windows kept behind (it may refuse SetForegroundWindow) would give a picture of the windows of the person
    $isInFront = [WinpcWindow]::IsWindow($handle) -and $w -gt 0 -and $h -gt 0
    foreach ($partX in 0.02, 0.25, 0.5, 0.75, 0.98) { foreach ($partY in 0.02, 0.25, 0.5, 0.75, 0.98) {
        if ([WinpcWindow]::SeenAt([int]($r.Left + $w * $partX), [int]($r.Top + $h * $partY)) -ne $handle) { $isInFront = $false }
    } }
    if (-not [WinpcWindow]::IsWindow($handle) -or $w -le 0 -or $h -le 0) { "no picture: the window is gone" | Out-File $log -Append -Encoding utf8 } else {
        $bitmap = New-Object System.Drawing.Bitmap $w, $h
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        if ($isInFront) { $graphics.CopyFromScreen($r.Left, $r.Top, 0, 0, $bitmap.Size); $hasPicture = $true } else {
            # 2: also what a browser inside it (WebView2) draws
            $hdc = $graphics.GetHdc(); $hasPicture = [WinpcWindow]::PrintWindow($handle, $hdc, 2); $graphics.ReleaseHdc($hdc)
            $colors = @{}
            for ($x = 0; $x -lt 20; $x++) { for ($y = 0; $y -lt 20; $y++) { $colors[$bitmap.GetPixel([int]($w * (0.03 + 0.047 * $x)), [int]($h * (0.03 + 0.047 * $y))).ToArgb()] = 1 } }
            $hasPicture = $hasPicture -and $colors.Count -gt 2
            $(if ($hasPicture) { "picture: drawn by the window itself (another one is in front of it)" } else { "no picture: another window is in front, and this one draws nothing (the screen of the person is not copied)" }) | Out-File $log -Append -Encoding utf8
        }
        if ($hasPicture) { $bitmap.Save("$here\window.png") }
        $graphics.Dispose(); $bitmap.Dispose()
    }
    # WHY: a program without a console (-H windowsgui, pythonw, rubyw) that starts powershell shows its console window
    "new console windows: $((& $consoleQuery) - $consolesBefore)" | Out-File $log -Append -Encoding utf8
    if ($settings.keysafter) {
        [WinpcWindow]::SetForegroundWindow($handle) | Out-Null
        Start-Sleep -Milliseconds 300
        if ([WinpcWindow]::GetForegroundWindow() -eq $handle) { [System.Windows.Forms.SendKeys]::SendWait($settings.keysafter); "keys after the picture sent" | Out-File $log -Append -Encoding utf8 }
        else { "KEYS NOT SENT: the window is not in front" | Out-File $log -Append -Encoding utf8 }
    }
}
$program.WaitForExit([int]([double]$settings.exitwait * 1000)) | Out-Null
"program ended: $($program.HasExited)" | Out-File $log -Append -Encoding utf8
# WHY: a program that did not close itself (a dialog waits for a person) must not stay on the screen of the user
if (-not $program.HasExited) { taskkill /T /F /PID $program.Id | Out-Null; "program and its children stopped" | Out-File $log -Append -Encoding utf8 }
Start-Sleep -Milliseconds 500
"windows left with that title: $([WinpcWindow]::Find($settings.title))" | Out-File $log -Append -Encoding utf8
"done" | Out-File $log -Append -Encoding utf8
PS1

ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 winpc "New-Item -ItemType Directory -Force -Path \"\$env:USERPROFILE\\$REMOTE\" | Out-Null; Remove-Item \"\$env:USERPROFILE\\$REMOTE\\*\" -ErrorAction SilentlyContinue" 2>&1 | grep -v '^\*\*' || true
scp -q -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 "$WORK/window.ps1" "$WORK/settings.txt" "winpc:$(echo "$REMOTE" | tr '\\' '/')/"
# WHY Interactive: the task runs in the session of the user that is open on the screen, so the window is seen
ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 winpc '
$d = "$env:USERPROFILE\'"$REMOTE"'"
# WHY conhost --headless: Windows Terminal, the terminal of Windows 11, ignores -WindowStyle Hidden, so a terminal
# window was seen on the screen before the program (the user took it for a console of the program)
$action = New-ScheduledTaskAction -Execute "conhost.exe" -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$d\window.ps1`""
$user = (Get-CimInstance Win32_ComputerSystem).UserName
if (-not $user) { "nobody is signed in on the screen of winpc: no window can be seen"; exit 1 }
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive
# WHY a priority: Windows gives a task a lower one (7) than a program the person opens. Beside a render of another session
# the window then came after a minute and its page never; 4 is the ordinary one
$settings = New-ScheduledTaskSettingsSet -Priority 4
Register-ScheduledTask -TaskName "'"$TASK"'" -Action $action -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName "'"$TASK"'"
' 2>&1 | grep -v '^\*\*' | tee "$WORK/start.txt" || true
if grep -q "^nobody is signed in" "$WORK/start.txt"; then exit 1; fi
# WHY more than once: the window goes on without this connection, which breaks now and then and then said nothing for ever
for attempt in 1 2 3 4 5; do
    ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 winpc '
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$d = "$env:USERPROFILE\'"$REMOTE"'"
for ($i = 0; $i -lt '"$LIMIT"'; $i++) { Start-Sleep 1; if ((Test-Path "$d\window.log") -and (Select-String -Path "$d\window.log" -Pattern "^done" -Quiet)) { break } }
Unregister-ScheduledTask -TaskName "'"$TASK"'" -Confirm:$false -ErrorAction SilentlyContinue
Get-Content "$d\window.log"
if ((Test-Path "$d\out.txt") -and (Get-Item "$d\out.txt").Length -gt 0) {
    # WHY the FAIL lines first: a long check prints hundreds of lines, and a step that failed early was not in the last ones
    $printed = @(Get-Content "$d\out.txt" -Encoding UTF8)
    $early = @($printed | Select-Object -SkipLast 60 | Where-Object { $_ -match "^FAIL" })
    if ($early.Count -gt 0) { "--- failed before the last 60 lines:"; $early }
    "--- what the program printed (the last 60 of $($printed.Count) lines):"; $printed | Select-Object -Last 60
}
if ((Test-Path "$d\err.txt") -and (Get-Item "$d\err.txt").Length -gt 0) { "--- the errors of the program:"; Get-Content "$d\err.txt" | Select-Object -Last 15 }
"== the whole answer =="
' > "$WORK/answer.txt" 2>&1 || true
    if grep -q "^== the whole answer ==" "$WORK/answer.txt"; then break; fi
    echo "the connection to winpc broke (try $attempt), once more"
    sleep 5
done
grep -v -e '^\*\*' -e "^== the whole answer ==" "$WORK/answer.txt" | tee "$WORK/result.txt" || true
if grep -q "^busy:" "$WORK/result.txt"; then exit 3; fi
if scp -q -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 "winpc:$(echo "$REMOTE" | tr '\\' '/')/window.png" "$OUT" 2>/dev/null; then echo "picture: $OUT"; else echo "no picture"; fi
ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 winpc "Remove-Item -Recurse -Force \"\$env:USERPROFILE\\$REMOTE\"" > /dev/null 2>&1 || true
