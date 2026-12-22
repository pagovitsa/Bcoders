package gr.bcoders.lab;

import java.io.*;

public final class PolicyTest {
    public static void main(String[] args) throws IOException {
        if (args.length > 0) {
            System.out.write(Voucher.read(System.in, () -> false));
            return;
        }
        ByteArrayInputStream stream = new ByteArrayInputStream(new byte[9000]);
        try {
            Voucher.read(stream, () -> stream.available() < 9000);
            throw new AssertionError("Cancellation ignored");
        } catch (InterruptedIOException expected) {
            if (stream.available() == 0) throw new AssertionError("Read past cancellation");
        }
        try {
            Voucher.read(new ByteArrayInputStream("%PDF-1.7".getBytes()), () -> false);
            throw new AssertionError("Partial PDF accepted");
        } catch (IOException expected) { /* rejected */ }
        if (!Policy.local(Policy.HOME + "api/state?x=3")) throw new AssertionError();
        for (String url : new String[]{null, "file:///tmp/x", "javascript:void(0)", "https://example.invalid/",
                "http://127.0.0.1:39141@other.invalid/", "http://127.0.0.1:39142/",
                "http://127.0.0.1:39141.invalid/", Policy.HOME + "bad%zz"}) {
            if (Policy.local(url)) throw new AssertionError(url);
        }
        for (String width : new String[]{"48", "80", "102"}) {
            String url = Policy.pdf("CODE_1-2", width);
            if (!(Policy.HOME + "api/pdf?code=CODE_1-2&width=" + width).equals(url)) throw new AssertionError();
        }
        for (String code : new String[]{null, "", "../x", "abc&width=80", "a%00"}) {
            if (Policy.pdf(code, "80") != null) throw new AssertionError(code);
        }
        if (Policy.pdf("OK", "55") != null || Policy.pdf("OK", null) != null) throw new AssertionError();
        System.out.println("PASS local navigation and PDF policy");
    }
}
