package gr.bcoders.lab;

import java.net.URI;

final class Policy {
    static final String HOME = "http://127.0.0.1:39141/";

    static boolean local(String url) {
        if (url == null || !url.startsWith(HOME)) return false;
        try {
            return "127.0.0.1:39141".equals(URI.create(url).getRawAuthority());
        } catch (IllegalArgumentException invalid) {
            return false;
        }
    }

    static String pdf(String code, String width) {
        if (code == null || !code.matches("[A-Za-z0-9_-]{1,128}") ||
                width == null || !width.matches("48|80|102")) return null;
        return HOME + "api/pdf?code=" + code + "&width=" + width;
    }
}
