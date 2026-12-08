package com.collectiverse.collectiverse.security;

import static org.junit.jupiter.api.Assertions.*;

import java.lang.reflect.Field;
import java.util.Base64;
import java.util.Map;

import org.junit.jupiter.api.Test;

/** F01 – Pruebas unitarias del CAPTCHA (no necesitan base de datos ni contexto de Spring). */
class CaptchaServiceTest {

    private final CaptchaService service = new CaptchaService();

    /** La respuesta solo vive en el servidor: se lee por reflexión para simular a una persona que la resuelve. */
    @SuppressWarnings("unchecked")
    private String answerOf(String id) throws Exception {
        Field f = CaptchaService.class.getDeclaredField("pending");
        f.setAccessible(true);
        Object entry = ((Map<String, Object>) f.get(service)).get(id);
        var m = entry.getClass().getDeclaredMethod("answer");
        m.setAccessible(true);
        return (String) m.invoke(entry);
    }

    @Test
    void generaUnaImagenPngEnBase64() {
        var challenge = service.generate();
        assertNotNull(challenge.id());
        assertTrue(challenge.image().startsWith("data:image/png;base64,"));
        byte[] png = Base64.getDecoder().decode(challenge.image().substring("data:image/png;base64,".length()));
        assertEquals((byte) 0x89, png[0]);   // firma PNG
        assertEquals((byte) 'P', png[1]);
    }

    @Test
    void aceptaLaRespuestaCorrectaSinImportarMayusculasNiEspacios() throws Exception {
        var challenge = service.generate();
        String answer = answerOf(challenge.id());
        assertEquals(5, answer.length());
        assertTrue(service.verify(challenge.id(), "  " + answer.toLowerCase() + " "));
    }

    @Test
    void rechazaUnaRespuestaIncorrecta() {
        var challenge = service.generate();
        assertFalse(service.verify(challenge.id(), "XXXXX-no"));
    }

    @Test
    void esDeUnSoloUso_inclusoSiSeAcierta() throws Exception {
        var challenge = service.generate();
        String answer = answerOf(challenge.id());
        assertTrue(service.verify(challenge.id(), answer));
        assertFalse(service.verify(challenge.id(), answer), "un CAPTCHA ya usado no puede reutilizarse");
    }

    @Test
    void unIntentoFalladoConsumeElDesafio() throws Exception {
        var challenge = service.generate();
        String answer = answerOf(challenge.id());
        assertFalse(service.verify(challenge.id(), "incorrecta"));
        assertFalse(service.verify(challenge.id(), answer), "tras fallar hay que pedir un CAPTCHA nuevo");
    }

    @Test
    void rechazaDatosNulosOIdsDesconocidos() {
        assertFalse(service.verify(null, "ABCDE"));
        assertFalse(service.verify("id-inexistente", null));
        assertFalse(service.verify("id-inexistente", "ABCDE"));
    }
}
