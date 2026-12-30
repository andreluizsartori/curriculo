[Setup]
AppId={{6E0B5C0A-7C1B-4B0E-9C57-2F4B7A1D8E31}
AppName=Meu Currículo
AppVersion=1.0.1
AppPublisher=André Luiz Sartori
DefaultDirName={autopf}\Meu Curriculo
DisableProgramGroupPage=yes
DisableDirPage=yes
PrivilegesRequired=lowest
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
Source: "pronto\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion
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
  Result := not (TemVersao(HKLM, 'SOFTWARE\WOW6432Node') or TemVersao(HKLM, 'SOFTWARE') or TemVersao(HKCU, 'Software'));
end;
