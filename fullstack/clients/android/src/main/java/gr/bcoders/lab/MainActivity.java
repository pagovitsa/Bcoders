package gr.bcoders.lab;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Proxy;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String HOME = Policy.HOME;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private WebView web;
    private Preview active;

    private static boolean local(Uri uri) {
        return Policy.local(uri.toString());
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setFitsSystemWindows(true);
        Button retry = new Button(this);
        retry.setText("Επανασύνδεση");
        retry.setOnClickListener(v -> web.loadUrl(HOME));
        root.addView(retry);
        web = new WebView(this);
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);

        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setSupportMultipleWindows(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!local(uri)) return true;
                if ("/api/pdf".equals(uri.getPath())) {
                    if (request.isForMainFrame() && "GET".equals(request.getMethod())) preview(uri);
                    return true;
                }
                return false;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (local(request.getUrl())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    Toast.makeText(MainActivity.this, "Ελέγξτε τη σύνδεση και πατήστε Επανασύνδεση.",
                            Toast.LENGTH_LONG).show();
                }
            }
        });
        web.setDownloadListener((url, agent, disposition, type, size) -> preview(Uri.parse(url)));
        web.loadUrl(HOME);
    }

    private void preview(Uri uri) {
        if (active != null || !local(uri) || !"/api/pdf".equals(uri.getEncodedPath())) return;
        String code = uri.getQueryParameter("code");
        String width = uri.getQueryParameter("width");
        String url = Policy.pdf(code, width);
        if (url == null) return;
        String cookie = CookieManager.getInstance().getCookie(url);
        if (cookie == null) return;
        active = new Preview();
        active.start(url, cookie);
    }

    private final class Preview {
        private final ImageView image = new ImageView(MainActivity.this);
        private final AlertDialog dialog = new AlertDialog.Builder(MainActivity.this)
                .setTitle("Λήψη PDF…").setView(image).setNegativeButton("Ακύρωση", null).create();
        private volatile HttpURLConnection connection;
        private volatile boolean cancelled;

        void start(String url, String cookie) {
            dialog.setOnDismissListener(ignored -> {
                cancelled = true;
                active = null;
                HttpURLConnection running = connection;
                if (running != null) running.disconnect();
                image.setImageDrawable(null);
            });
            dialog.show();
            worker.execute(() -> {
                try {
                    Bitmap bitmap = download(url, cookie);
                    runOnUiThread(() -> {
                        if (cancelled || !dialog.isShowing()) return;
                        dialog.setTitle("Προεπισκόπηση εκτύπωσης");
                        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setText("Κλείσιμο");
                        image.setAdjustViewBounds(true);
                        image.setImageBitmap(bitmap);
                    });
                } catch (IOException | RuntimeException error) {
                    runOnUiThread(() -> {
                        if (!cancelled) dialog.setTitle("Η λήψη PDF απέτυχε");
                    });
                }
            });
        }

        private Bitmap download(String url, String cookie) throws IOException {
            File file = File.createTempFile("preview", ".pdf", getCacheDir());
            try {
                connection = (HttpURLConnection) new URL(url).openConnection(Proxy.NO_PROXY);
                connection.setInstanceFollowRedirects(false);
                connection.setUseCaches(false);
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(10000);
                connection.setRequestProperty("Cookie", cookie);
                if (cancelled || connection.getResponseCode() != 200 ||
                        !"application/pdf".equalsIgnoreCase(connection.getContentType())) throw new IOException();
                try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(file)) {
                    output.write(Voucher.read(input, () -> cancelled));
                }
                if (cancelled) throw new IOException();
                try (PdfRenderer renderer = new PdfRenderer(
                        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY))) {
                    if (renderer.getPageCount() != 1) throw new IOException();
                    try (PdfRenderer.Page page = renderer.openPage(0)) {
                        int height = Math.round(900f * page.getHeight() / page.getWidth());
                        if (height <= 0 || height > 2400) throw new IOException();
                        Bitmap bitmap = Bitmap.createBitmap(900, height, Bitmap.Config.ARGB_8888);
                        bitmap.eraseColor(Color.WHITE);
                        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_PRINT);
                        return bitmap;
                    }
                }
            } finally {
                if (connection != null) connection.disconnect();
                connection = null;
                file.delete();
            }
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (active != null) active.dialog.dismiss();
        worker.shutdownNow();
        web.stopLoading();
        web.destroy();
        super.onDestroy();
    }
}
