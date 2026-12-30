// Janela do Windows para o Meu Currículo. As telas são as mesmas do site (pasta "site"), abertas sem internet.
using System;
using System.Collections.Generic;
using System.Collections.Specialized;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MeuCurriculo
{
    static class Programa
    {
        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            int i = Array.IndexOf(args, "--teste");
            Application.Run(new Janela(i >= 0 && i + 1 < args.Length ? args[i + 1] : null, args.Contains("--segunda")));
        }
    }

    class Janela : Form
    {
        const string Casa = "https://meucurriculo.example/";
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        readonly string teste; // só usado na conferência automática

        readonly bool segunda; // a outra versão (32 ou 64 bits) já falhou

        public Janela(string pastaTeste, bool segundaTentativa)
        {
            teste = pastaTeste;
            segunda = segundaTentativa;
            Text = "Meu Currículo";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition = FormStartPosition.CenterScreen;
            var tela = Screen.PrimaryScreen.WorkingArea;
            float esc = DeviceDpi / 96f;
            Size = new Size(Math.Min((int)(820 * esc), tela.Width), Math.Min((int)(940 * esc), tela.Height));
            MinimumSize = new Size(Math.Min((int)(400 * esc), tela.Width), Math.Min((int)(500 * esc), tela.Height));
            BackColor = Color.FromArgb(241, 245, 245);
            Controls.Add(web);
            Load += async (s, e) =>
            {
                try
                {
                    string dados = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MeuCurriculo", "Dados");
                    var amb = await CoreWebView2Environment.CreateAsync(null, dados, new CoreWebView2EnvironmentOptions { Language = "pt-BR" });
                    await web.EnsureCoreWebView2Async(amb);
                    Prepara();
                }
                catch (WebView2RuntimeNotFoundException)
                {
                    Registra("ERRO sem WebView2");
                    if (teste == null && MessageBox.Show("Falta um componente gratuito da Microsoft (WebView2). Quer abrir a página para baixar?", Text, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                        Abre("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
                    Close();
                }
                catch (Exception x)
                {
                    Falhou(x);
                    Close();
                }
            };
        }

        // Se a janela não abre, tenta a outra versão instalada; se nem ela, usa o navegador.
        void Falhou(Exception x)
        {
            string aqui = AppDomain.CurrentDomain.BaseDirectory;
            string outra = Environment.Is64BitProcess ? Path.Combine(aqui, "32", "MeuCurriculo.exe") : Path.GetFullPath(Path.Combine(aqui, "..", "MeuCurriculo.exe"));
            string v; try { v = CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch (Exception y) { v = y.GetType().Name; }
            string info = "versão " + Application.ProductVersion + ", programa " + (Environment.Is64BitProcess ? 64 : 32) + " bits, Windows " + (Environment.Is64BitOperatingSystem ? 64 : 32) + " bits (" + Environment.OSVersion.Version + "), WebView2 " + v + ": " + x.GetType().Name + " 0x" + x.HResult.ToString("X8") + " " + x.Message;
            Registra("falhou: " + info);
            try
            {
                string d = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MeuCurriculo");
                Directory.CreateDirectory(d);
                File.AppendAllText(Path.Combine(d, "erros.txt"), DateTime.Now + " " + info + Environment.NewLine + x + Environment.NewLine);
            }
            catch (Exception) { }
            if (!segunda && File.Exists(outra))
            {
                try { Process.Start(new ProcessStartInfo(outra, "--segunda" + (teste != null ? " --teste \"" + teste + "\"" : "")) { UseShellExecute = false }); return; }
                catch (Exception y) { Registra("falhou ao trocar: " + y.Message); }
            }
            Registra("navegador");
            if (teste != null) return;
            MessageBox.Show("A janela do programa não abriu neste computador, então vou abrir a versão do navegador, que faz a mesma coisa.\n\nSe puder, mande uma foto deste texto:\n" + info, Text, MessageBoxButtons.OK, MessageBoxIcon.Information);
            const string site = "https://andreluizsartori.github.io/curriculo/";
            foreach (string n in new[] { "chrome.exe", "msedge.exe" })
                foreach (var raiz in new[] { Microsoft.Win32.Registry.CurrentUser, Microsoft.Win32.Registry.LocalMachine })
                    using (var k = raiz.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + n))
                    {
                        var c = k == null ? null : k.GetValue(null) as string;
                        if (c == null || !File.Exists(c.Trim('"'))) continue;
                        try { Process.Start(new ProcessStartInfo(c.Trim('"'), "--app=" + site) { UseShellExecute = false }); return; } catch (Exception) { }
                    }
            Abre(site);
        }

        static string Site()
        {
            string a = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "site");
            return Directory.Exists(a) ? a : Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "site"));
        }

        void Prepara()
        {
            var c = web.CoreWebView2;
            c.SetVirtualHostNameToFolderMapping("meucurriculo.example", Site(), CoreWebView2HostResourceAccessKind.DenyCors);
            c.Settings.AreDevToolsEnabled = false;
            c.Settings.IsStatusBarEnabled = false;
            c.Settings.IsGeneralAutofillEnabled = false;
            c.Settings.IsPasswordAutosaveEnabled = false;
            c.NewWindowRequested += (s, e) => { e.Handled = true; Abre(e.Uri); };
            c.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(Casa, StringComparison.OrdinalIgnoreCase)) e.Cancel = true; };
            c.WebMessageReceived += Recebe;
            if (teste != null) c.NavigationCompleted += async (s, e) =>
            {
                Registra("abriu " + e.IsSuccess + " em " + (Environment.Is64BitProcess ? 64 : 32) + " bits");
                await c.ExecuteScriptAsync(File.ReadAllText(Path.Combine(teste, "teste.js")));
            };
            c.Navigate(Casa + "index.html");
        }

        async void Recebe(object s, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!e.Source.StartsWith(Casa, StringComparison.OrdinalIgnoreCase)) return;
            try
            {
                var m = json.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson);
                string acao = Convert.ToString(m["acao"]);
                if (acao == "teste" && teste != null)
                {
                    Registra(Convert.ToString(m["texto"]));
                    using (var f = File.Create(Path.Combine(teste, "tela.png"))) await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, f);
                    Close();
                    return;
                }
                string nome = Nome(Convert.ToString(m["nome"]));
                byte[] b = Convert.FromBase64String(Convert.ToString(m["dados"]));
                if (acao == "salvar") { Salva(nome, b); return; }

                string arq = Guarda(nome, b);
                if (acao == "whatsapp")
                {
                    Clipboard.SetFileDropList(new StringCollection { arq });
                    Registra("copiado " + Clipboard.GetFileDropList()[0]);
                    Manda(new { tipo = "zap" });
                    if (teste == null) Abre(TemWhatsApp() ? "whatsapp://" : "https://web.whatsapp.com/");
                }
                else if (acao == "imprimir")
                {
                    Registra("imprimir " + arq);
                    Manda(new { tipo = "aviso", texto = "Abri o PDF. Aperte Ctrl + P para imprimir." });
                    if (teste == null) Process.Start(new ProcessStartInfo(arq) { UseShellExecute = true });
                }
            }
            catch (Exception x)
            {
                Registra("ERRO " + x);
                Manda(new { tipo = "aviso", texto = "Não deu certo: " + x.Message });
            }
        }

        void Salva(string nome, byte[] b)
        {
            string arq;
            if (teste != null) arq = Path.Combine(teste, nome);
            else using (var d = new SaveFileDialog { FileName = nome, OverwritePrompt = true, InitialDirectory = Pasta(), Filter = nome.EndsWith(".docx") ? "Word (*.docx)|*.docx" : "PDF (*.pdf)|*.pdf" })
            {
                if (d.ShowDialog(this) != DialogResult.OK) return;
                arq = d.FileName;
            }
            File.WriteAllBytes(arq, b);
            Registra("salvo " + arq);
            Manda(new { tipo = "aviso", texto = "Arquivo salvo." });
        }

        static string Pasta()
        {
            string p = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Currículos");
            Directory.CreateDirectory(p);
            return p;
        }

        static string Guarda(string nome, byte[] b)
        {
            string p = Pasta(), arq = Path.Combine(p, nome);
            for (int i = 2; ; i++)
            {
                try { File.WriteAllBytes(arq, b); return arq; }
                catch (IOException) when (File.Exists(arq) && i < 50) // aberto em outro programa
                { arq = Path.Combine(p, Path.GetFileNameWithoutExtension(nome) + "-" + i + Path.GetExtension(nome)); }
            }
        }

        static string Nome(string n)
        {
            n = string.Concat((n ?? "").Where(ch => !Path.GetInvalidFileNameChars().Contains(ch)));
            if (!n.EndsWith(".pdf") && !n.EndsWith(".docx")) throw new InvalidOperationException("tipo de arquivo não permitido");
            return n;
        }

        static bool TemWhatsApp()
        {
            using (var k = Microsoft.Win32.Registry.ClassesRoot.OpenSubKey("whatsapp")) return k != null;
        }

        static void Abre(string u)
        {
            if (u.StartsWith("https://") || u == "whatsapp://") Process.Start(new ProcessStartInfo(u) { UseShellExecute = true });
        }

        void Manda(object o) { web.CoreWebView2.PostWebMessageAsJson(json.Serialize(o)); }

        void Registra(string t) { if (teste != null) File.AppendAllText(Path.Combine(teste, "registro.txt"), t + Environment.NewLine); }
    }
}
