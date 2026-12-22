package gr.bcoders.lab;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.IOException;
import java.io.InterruptedIOException;
import java.nio.charset.StandardCharsets;


final class Voucher {
    interface Cancellation { boolean getAsBoolean(); }
    static byte[] read(InputStream input, Cancellation cancelled) throws IOException {
        ByteArrayOutputStream data = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        while (!cancelled.getAsBoolean()) {
            int n = input.read(buffer);
            if (n < 0) break;
            if (data.size() + n > 2_000_000) throw new IOException("Oversized PDF");
            data.write(buffer, 0, n);
        }
        if (cancelled.getAsBoolean()) throw new InterruptedIOException();
        byte[] bytes = data.toByteArray();
        int tail = Math.min(64, bytes.length);
        if (bytes.length < 10 || !new String(bytes, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-")
                || !new String(bytes, bytes.length-tail, tail, StandardCharsets.US_ASCII).trim().endsWith("%%EOF"))
            throw new IOException("Incomplete PDF");
        return bytes;
    }
}
