package com.inatel.Q01.util;

import java.security.KeyFactory;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

public class KeyUtils {

    public static RSAPublicKey getPublicKeyFromPem(String pem) throws Exception {
        if (pem == null) throw new IllegalArgumentException("Public key PEM is null");
        // support escaped newlines in env vars
        pem = pem.replace("\\n", "\n").replace("\\r", "\r");
        String cleaned = pem.replace("-----BEGIN PUBLIC KEY-----", "")
            .replace("-----END PUBLIC KEY-----", "")
            .replaceAll("\\s+", "");
        // accept URL-safe base64 by mapping to standard base64
        cleaned = cleaned.replace('-', '+').replace('_', '/');
        // pad if necessary
        int mod = cleaned.length() % 4;
        if (mod != 0) cleaned += "=".repeat(4 - mod);
        byte[] decoded = Base64.getDecoder().decode(cleaned);
        X509EncodedKeySpec spec = new X509EncodedKeySpec(decoded);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return (RSAPublicKey) kf.generatePublic(spec);
    }

    public static RSAPrivateKey getPrivateKeyFromPem(String pem) throws Exception {
        if (pem == null) throw new IllegalArgumentException("Private key PEM is null");
        pem = pem.replace("\\n", "\n").replace("\\r", "\r");
        String cleaned = pem.replace("-----BEGIN PRIVATE KEY-----", "")
            .replace("-----END PRIVATE KEY-----", "")
            .replaceAll("\\s+", "");
        cleaned = cleaned.replace('-', '+').replace('_', '/');
        int mod = cleaned.length() % 4;
        if (mod != 0) cleaned += "=".repeat(4 - mod);
        byte[] decoded = Base64.getDecoder().decode(cleaned);
        PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(decoded);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return (RSAPrivateKey) kf.generatePrivate(spec);
    }
}
