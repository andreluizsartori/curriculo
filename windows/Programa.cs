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
            Application.Run(new Janela(args.Length > 1 && args[0] == "--teste" ? args[1] : null));
        }
    }

    class Janela : Form
    {
        const string Casa = "https://meucurriculo.example/";
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        readonly string teste; // só usado na conferência automática

        public Janela(string pastaTeste)
        {
            teste = pastaTeste;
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
                    Registra("ERRO " + x);
                    if (teste == null) MessageBox.Show("Não consegui abrir o programa.\n\n" + x.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
                    Close();
                }
            };
        }

        void Prepara()
        {
            var c = web.CoreWebView2;
            c.SetVirtualHostNameToFolderMapping("meucurriculo.example", Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "site"), CoreWebView2HostResourceAccessKind.DenyCors);
            c.Settings.AreDevToolsEnabled = false;
            c.Settings.IsStatusBarEnabled = false;
            c.Settings.IsGeneralAutofillEnabled = false;
            c.Settings.IsPasswordAutosaveEnabled = false;
            c.NewWindowRequested += (s, e) => { e.Handled = true; Abre(e.Uri); };
            c.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(Casa, StringComparison.OrdinalIgnoreCase)) e.Cancel = true; };
            c.WebMessageReceived += Recebe;
            if (teste != null) c.NavigationCompleted += async (s, e) =>
            {
                Registra("abriu " + e.IsSuccess);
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
