[Setup]
AppId={{6E0B5C0A-7C1B-4B0E-9C57-2F4B7A1D8E31}
AppName=Meu Currículo
AppVersion=1.0.2
AppPublisher=André Luiz Sartori
DefaultDirName={autopf}\Meu Curriculo
DisableProgramGroupPage=yes
DisableDirPage=yes
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=saida
OutputBaseFilename=MeuCurriculo-Instalador
SetupIconFile=icone.ico
UninstallDisplayIcon={app}\MeuCurriculo.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
[Languages]
Name: "pt"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[InstallDelete]
Type: filesandordirs; Name: "{app}\runtimes"
Type: files; Name: "{app}\WebView2Loader.dll"
[Files]
Source: "pronto\site\*"; DestDir: "{app}\site"; Flags: recursesubdirs ignoreversion
; Windows de 64 bits: programa de 64 e o de 32 como reserva
Source: "pronto\x64\*"; DestDir: "{app}"; Flags: ignoreversion; Check: Is64BitInstallMode
Source: "pronto\x86\*"; DestDir: "{app}\32"; Flags: ignoreversion; Check: Is64BitInstallMode
; Windows de 32 bits
Source: "pronto\x86\*"; DestDir: "{app}"; Flags: ignoreversion; Check: not Is64BitInstallMode
Source: "MicrosoftEdgeWebview2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: FaltaWebView2
[Icons]
Name: "{autoprograms}\Meu Currículo"; Filename: "{app}\MeuCurriculo.exe"
Name: "{autodesktop}\Meu Currículo"; Filename: "{app}\MeuCurriculo.exe"
[Run]
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; StatusMsg: "Instalando um componente da Microsoft..."; Check: FaltaWebView2
Filename: "{app}\MeuCurriculo.exe"; Description: "Abrir o Meu Currículo"; Flags: nowait postinstall skipifsilent
[Code]
function TemVersao(Raiz: Integer; Chave: String): Boolean;
var v: String;
begin
  Result := RegQueryStringValue(Raiz, Chave + '\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) and (v <> '') and (v <> '0.0.0.0');
end;
function FaltaWebView2: Boolean;
begin
  Result := not (TemVersao(HKLM32, 'SOFTWARE') or TemVersao(HKLM, 'SOFTWARE') or TemVersao(HKCU, 'Software'));
end;
