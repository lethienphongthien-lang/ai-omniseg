; Inno Setup script. Build: iscc /DAppVersion=0.4.4 installer/omniseg.iss  (expects dist/OmniSeg)
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif

[Setup]
AppId={{6B1F6C2E-3C41-4E0B-9A57-0A5E0B1D0A11}
AppName=OmniSeg
AppVersion={#AppVersion}
AppPublisher=OmniSeg
DefaultDirName={autopf}\OmniSeg
DefaultGroupName=OmniSeg
UninstallDisplayIcon={app}\OmniSeg.exe
OutputDir=..\dist-installer
OutputBaseFilename=OmniSeg-Setup
Compression=lzma2/fast
SolidCompression=no
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
DiskSpanning=no

[Files]
Source: "..\dist\OmniSeg\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion

[Icons]
Name: "{group}\OmniSeg"; Filename: "{app}\OmniSeg.exe"
Name: "{autodesktop}\OmniSeg"; Filename: "{app}\OmniSeg.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Tạo biểu tượng ngoài Desktop"; Flags: unchecked

[Run]
Filename: "{app}\OmniSeg.exe"; Description: "Mở OmniSeg"; Flags: nowait postinstall skipifsilent
