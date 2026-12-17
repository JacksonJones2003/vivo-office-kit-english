# Docks the app-mode Chrome/Edge window for Google Photos inside vivo Office Kit.
# Launched by main_prefix.js. This is an experimental Win32 technique: it reparents a
# real browser window (so Google sign-in keeps working) as a child of OfficeKit's window.
param([Parameter(Mandatory = $true)][long]$Parent, [Parameter(Mandatory = $true)][int]$ChildPid, [int]$Inset = 149, [string]$InsetFile = '', [int]$TopClip = 30, [int]$Gutter = 7, [int]$TimeoutSeconds = 20)
$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class VokDock {
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left, Top, Right, Bottom; }

    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll", SetLastError = true)] public static extern IntPtr SetParent(IntPtr child, IntPtr parent);
    [DllImport("user32.dll")] public static extern IntPtr GetParent(IntPtr child);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int index);
    [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hWnd, int index, int value);
    [DllImport("user32.dll", SetLastError = true)] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int w, int h, uint flags);
    [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int cmd);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);

    public static void Init() { SetProcessDPIAware(); }

    static int gutter, borderW, borderH, titleClip, origStyle, origExStyle, origStyleValid;

    public static bool Dock(IntPtr child, IntPtr parent, int inset, int topClip, int gutterPx) {
        gutter = gutterPx;
        borderW = gutter * 2;
        borderH = gutter;
        titleClip = topClip;
        const int GWL_STYLE = -16, GWL_EXSTYLE = -20;
        const int WS_POPUP = unchecked((int)0x80000000);
        const int WS_CHILD = 0x40000000, WS_VISIBLE = 0x10000000;
        const int WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000, WS_MINIMIZEBOX = 0x00020000, WS_MAXIMIZEBOX = 0x00010000, WS_SYSMENU = 0x00080000, WS_MAXIMIZE = 0x01000000, WS_MINIMIZE = 0x20000000;
        const int WS_EX_DLGMODALFRAME = 0x00000001, WS_EX_WINDOWEDGE = 0x00000100, WS_EX_CLIENTEDGE = 0x00000200, WS_EX_APPWINDOW = 0x00040000;
        int style = GetWindowLong(child, GWL_STYLE);
        origStyle = style;
        origExStyle = GetWindowLong(child, GWL_EXSTYLE);
        origStyleValid = 1;
        style &= ~(WS_POPUP | WS_CAPTION | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX | WS_SYSMENU | WS_MAXIMIZE | WS_MINIMIZE);
        style |= WS_CHILD | WS_VISIBLE;
        SetWindowLong(child, GWL_STYLE, style);
        int ex = GetWindowLong(child, GWL_EXSTYLE);
        ex &= ~(WS_EX_DLGMODALFRAME | WS_EX_WINDOWEDGE | WS_EX_CLIENTEDGE | WS_EX_APPWINDOW);
        SetWindowLong(child, GWL_EXSTYLE, ex);
        SetParent(child, parent);
        if (GetParent(child) != parent) return false;
        ShowWindow(child, 5);
        Fit(child, parent, inset, true);
        return true;
    }

    public static bool Fit(IntPtr child, IntPtr parent, int inset, bool force = false) {
        RECT parentRect, childRect;
        if (!GetClientRect(parent, out parentRect)) return false;
        int w = Math.Max(0, parentRect.Right - inset) + borderW;
        int h = Math.Max(0, parentRect.Bottom) + titleClip + borderH;
        if (!force) {
            if (!GetWindowRect(child, out childRect)) return false;
            if (childRect.Right - childRect.Left == w && childRect.Bottom - childRect.Top == h) return false;
        }
        const uint SWP_NOACTIVATE = 0x0010, SWP_FRAMECHANGED = 0x0020, SWP_SHOWWINDOW = 0x0040;
        return SetWindowPos(child, IntPtr.Zero, inset - gutter, -titleClip, w, h, SWP_NOACTIVATE | SWP_FRAMECHANGED | SWP_SHOWWINDOW);
    }

    public static void ShowStandalone(IntPtr child) {
        if (origStyleValid == 1) {
            SetWindowLong(child, -16, origStyle);
            SetWindowLong(child, -20, origExStyle);
        }
        SetWindowPos(child, IntPtr.Zero, 100, 80, 1280, 900, 0x0040);
        ShowWindow(child, 1);
        SetForegroundWindow(child);
    }
}
'@

[VokDock]::Init()
$parentH = [IntPtr]$Parent

function Get-LiveInset([int]$Fallback) {
    if ($InsetFile) {
        try {
            if (Test-Path -LiteralPath $InsetFile) {
                $txt = (Get-Content -LiteralPath $InsetFile -Raw).Trim()
                if ($txt -match '^\d+$') { return [int]$txt }
            }
        } catch {}
    }
    return $Fallback
}
$liveInset = Get-LiveInset $Inset

$deadline = (Get-Date).AddSeconds($TimeoutSeconds)
$childH = [IntPtr]::Zero
while ((Get-Date) -lt $deadline) {
    try {
        $p = Get-Process -Id $ChildPid -ErrorAction Stop
        if ($p.MainWindowHandle -ne [IntPtr]::Zero) { $childH = $p.MainWindowHandle; break }
    } catch {}
    Start-Sleep -Milliseconds 150
}
if ($childH -eq [IntPtr]::Zero) { [Console]::Out.WriteLine('FAILED no-browser-window'); exit 3 }
if (-not [VokDock]::IsWindow($parentH)) {
    try { [VokDock]::ShowStandalone($childH) } catch {}
    [Console]::Out.WriteLine('FAILED parent-window')
    exit 2
}

try {
    if (-not [VokDock]::Dock($childH, $parentH, $liveInset, $TopClip, $Gutter)) {
        [VokDock]::ShowStandalone($childH)
        [Console]::Out.WriteLine('FAILED set-parent')
        exit 4
    }
} catch {
    try { [VokDock]::ShowStandalone($childH) } catch {}
    [Console]::Out.WriteLine('FAILED ' + $_.Exception.Message)
    exit 4
}

[Console]::Out.WriteLine('DOCKED')
[Console]::Out.Flush()

# Reparented windows keep their coordinates relative to the parent, so moving the
# parent moves the embedded browser automatically. Only the size needs watching.
while ($true) {
    Start-Sleep -Milliseconds 150
    try {
        if (-not [VokDock]::IsWindow($parentH) -or -not [VokDock]::IsWindow($childH)) { break }
        $liveInset = Get-LiveInset $liveInset
        [void][VokDock]::Fit($childH, $parentH, $liveInset, $false)
    } catch { break }
}
exit 0
