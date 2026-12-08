package com.collectiverse.collectiverse.security;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.geom.CubicCurve2D;
import java.awt.geom.Rectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

/**
 * F01 – CAPTCHA propio (sin servicios externos ni claves de API).
 *
 * Genera una imagen PNG con 5 caracteres deformados y ruido. La respuesta correcta solo se guarda
 * en el servidor (en memoria) junto con un id; el cliente recibe el id y la imagen. Cada captcha:
 *  - es de un solo uso (se consume al verificarlo, acierte o falle),
 *  - caduca a los 2 minutos.
 *
 * Los caracteres se dibujan a partir de una fuente de puntos 5x7 definida en este archivo, de modo que
 * NO depende de las fuentes instaladas en el sistema (en contenedores sin fontconfig, Font/drawString falla).
 */
@Service
public class CaptchaService {

    /** Lo que recibe el cliente: id del desafío y la imagen como data URI (data:image/png;base64,...). */
    public record Challenge(String id, String image) {
    }

    private record Entry(String answer, long expiresAt) {
    }

    private static final int LENGTH = 5;
    private static final long TTL_MS = 120_000;       // 2 minutos
    private static final int MAX_PENDING = 5_000;     // tope de desafíos vivos (evita llenar la memoria)
    private static final int WIDTH = 200;
    private static final int HEIGHT = 70;

    // Sin caracteres que se confunden entre sí (I/1/O/0, B/8, S/5, Z/2, Q/G)
    private static final String ALPHABET = "ACDEFGHJKLMNPRTUVWXY234679";

    // Fuente 5x7: 7 filas por carácter, '#' = punto encendido
    private static final Map<Character, String[]> FONT = Map.ofEntries(
            Map.entry('A', new String[] { ".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#" }),
            Map.entry('C', new String[] { ".###.", "#...#", "#....", "#....", "#....", "#...#", ".###." }),
            Map.entry('D', new String[] { "####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####." }),
            Map.entry('E', new String[] { "#####", "#....", "#....", "####.", "#....", "#....", "#####" }),
            Map.entry('F', new String[] { "#####", "#....", "#....", "####.", "#....", "#....", "#...." }),
            Map.entry('G', new String[] { ".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###." }),
            Map.entry('H', new String[] { "#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#" }),
            Map.entry('J', new String[] { "..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.." }),
            Map.entry('K', new String[] { "#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#" }),
            Map.entry('L', new String[] { "#....", "#....", "#....", "#....", "#....", "#....", "#####" }),
            Map.entry('M', new String[] { "#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#" }),
            Map.entry('N', new String[] { "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#" }),
            Map.entry('P', new String[] { "####.", "#...#", "#...#", "####.", "#....", "#....", "#...." }),
            Map.entry('R', new String[] { "####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#" }),
            Map.entry('T', new String[] { "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.." }),
            Map.entry('U', new String[] { "#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###." }),
            Map.entry('V', new String[] { "#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.." }),
            Map.entry('W', new String[] { "#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#" }),
            Map.entry('X', new String[] { "#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#" }),
            Map.entry('Y', new String[] { "#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.." }),
            Map.entry('2', new String[] { ".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####" }),
            Map.entry('3', new String[] { "####.", "....#", "....#", ".###.", "....#", "....#", "####." }),
            Map.entry('4', new String[] { "...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#." }),
            Map.entry('6', new String[] { "..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###." }),
            Map.entry('7', new String[] { "#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..." }),
            Map.entry('9', new String[] { ".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.." }));

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Entry> pending = new ConcurrentHashMap<>();

    static {
        System.setProperty("java.awt.headless", "true");
    }

    /** Crea un desafío nuevo. */
    public Challenge generate() {
        purge();
        String answer = randomText();
        String id = UUID.randomUUID().toString();
        pending.put(id, new Entry(answer, System.currentTimeMillis() + TTL_MS));
        return new Challenge(id, "data:image/png;base64," + Base64.getEncoder().encodeToString(render(answer)));
    }

    /**
     * Verifica la respuesta. El desafío se elimina SIEMPRE (un captcha fallado no se puede reintentar),
     * así que el cliente debe pedir uno nuevo después de cada intento.
     */
    public boolean verify(String id, String answer) {
        if (id == null || answer == null) return false;
        Entry entry = pending.remove(id);
        if (entry == null || entry.expiresAt() < System.currentTimeMillis()) return false;
        return entry.answer().equalsIgnoreCase(answer.trim());
    }

    // ------------------------------------------------------------------ interno

    private void purge() {
        long now = System.currentTimeMillis();
        pending.entrySet().removeIf(e -> e.getValue().expiresAt() < now);
        if (pending.size() >= MAX_PENDING) pending.clear(); // ataque de inundación: se descartan todos
    }

    private String randomText() {
        StringBuilder sb = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        return sb.toString();
    }

    byte[] render(String text) {
        BufferedImage img = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setColor(new Color(244, 245, 250));
            g.fillRect(0, 0, WIDTH, HEIGHT);

            noiseCurves(g, 4);                      // ruido detrás del texto
            drawText(g, text);
            noiseCurves(g, 3);                      // ruido encima del texto
            noiseDots(g, 160);
        } finally {
            g.dispose();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            javax.imageio.ImageIO.write(img, "png", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo generar el captcha", e);
        }
    }

    private void drawText(Graphics2D g, String text) {
        final double cell = 4.6;                                  // tamaño de cada punto de la fuente
        final double glyphW = 5 * cell, glyphH = 7 * cell;
        final double slot = (double) (WIDTH - 20) / text.length();
        for (int i = 0; i < text.length(); i++) {
            String[] rows = FONT.get(text.charAt(i));
            double cx = 10 + slot * i + slot / 2;
            double cy = HEIGHT / 2.0 + (random.nextDouble() - 0.5) * 12;
            AffineTransform old = g.getTransform();
            g.translate(cx, cy);
            g.rotate((random.nextDouble() - 0.5) * 0.7);          // ±0,35 rad
            g.shear((random.nextDouble() - 0.5) * 0.35, 0);
            g.setColor(new Color(20 + random.nextInt(90), 20 + random.nextInt(90), 60 + random.nextInt(120)));
            for (int r = 0; r < rows.length; r++) {
                for (int c = 0; c < rows[r].length(); c++) {
                    if (rows[r].charAt(c) != '#') continue;
                    double j = 0.5;                               // pequeña vibración de cada punto
                    g.fill(new Rectangle2D.Double(
                            -glyphW / 2 + c * cell + (random.nextDouble() - 0.5) * j,
                            -glyphH / 2 + r * cell + (random.nextDouble() - 0.5) * j,
                            cell + 0.6, cell + 0.6));
                }
            }
            g.setTransform(old);
        }
    }

    private void noiseCurves(Graphics2D g, int count) {
        for (int i = 0; i < count; i++) {
            g.setColor(new Color(60 + random.nextInt(150), 60 + random.nextInt(150), 60 + random.nextInt(150)));
            g.setStroke(new BasicStroke(1.2f + random.nextFloat() * 1.3f));
            g.draw(new CubicCurve2D.Double(
                    0, random.nextInt(HEIGHT),
                    WIDTH * 0.3, random.nextInt(HEIGHT),
                    WIDTH * 0.7, random.nextInt(HEIGHT),
                    WIDTH, random.nextInt(HEIGHT)));
        }
    }

    private void noiseDots(Graphics2D g, int count) {
        for (int i = 0; i < count; i++) {
            g.setColor(new Color(random.nextInt(200), random.nextInt(200), random.nextInt(200)));
            g.fillOval(random.nextInt(WIDTH), random.nextInt(HEIGHT), 2, 2);
        }
    }
}
