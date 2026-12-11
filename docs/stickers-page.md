# Stickers Page — Lógica de Negocio

## Propósito

Página para **ganar stickers** respondiendo preguntas de trivia asociadas al álbum.

## Endpoint

**GET** `/api/user/album/{album_code}/question`
- Requiere autenticación (`Bearer` token)
- Retorna una pregunta a la vez

## Estructura de la pregunta

```json
{
  "alb_que_que": 8,
  "alb_que_alb": 38190504,
  "alb_que_date": "20250707055943",
  "alb_que_lan": 2,
  "alb_que_cons": 1,
  "alb_que_pre": "QUIÉN TIENE EL RÉCORD DE PARTIDOS INVICTO",
  "alb_que_opc1": "MILLONARIOS",
  "alb_que_opc2": "TOLIMA",
  "alb_que_opc3": "BUCARAMANGA",
  "alb_que_opc4": "NACIONAL",
  "alb_que_opc5": "PEREIRA",
  "alb_que_res": "A",
  "alb_que_dsen": "10/6/2020",
  "alb_que_control": "1",
  "alb_que_users": "Camilo",
  "alb_que_eval": "S",
  "alb_que_video": null,
  "alb_que_imagen": null,
  "alb_que_typ": 1
}
```

## Tipo de contenido de la pregunta

La pregunta puede presentarse en 3 formatos según los campos disponibles:

| Campo              | Tipo    | Descripción                          |
|--------------------|---------|--------------------------------------|
| `alb_que_pre`      | string  | Pregunta en texto                    |
| `alb_que_imagen`   | string? | URL de imagen (pregunta visual)      |
| `alb_que_video`    | string? | URL de video (pregunta en video)     |

**Regla de visualización:** Mostrar el contenido que NO sea `null`. Pueden combinarse (ej: imagen + texto).

## Opciones de respuesta

- `alb_que_opc1` a `alb_que_opc5` — Hasta 5 opciones de respuesta
- Opciones con valor `null` no deben mostrarse
- `alb_que_res` — Respuesta correcta: `"A"` = opc1, `"B"` = opc2, `"C"` = opc3, `"D"` = opc4, `"E"` = opc5

## Pendiente por definir

- [ ] ¿Endpoint POST para enviar la respuesta seleccionada?
- [ ] ¿Qué sucede al responder correctamente? (¿se recibe el sticker ganado en la respuesta?)
- [ ] ¿Qué sucede al responder incorrectamente? (¿se puede reintentar?)
- [ ] ¿Hay límite de tiempo para responder?
- [ ] ¿Hay límite de preguntas por día/sesión?
- [ ] `alb_que_typ` — ¿Qué tipos existen y cómo afectan la UI?
- [ ] ¿Se muestra feedback visual al acertar/fallar?
