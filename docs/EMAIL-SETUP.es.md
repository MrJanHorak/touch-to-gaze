# Preparar el envío y la lectura (para un ayudante)

[Deutsch](EMAIL-SETUP.de.md) · [English](EMAIL-SETUP.md) · [Français](EMAIL-SETUP.fr.md)

Después, la persona podrá enviar por correo lo que escribe, sin ayuda, a la gente que elijan juntos. Si quieres, también podrá leer sus correos y ver sus fotos. **Un solo script lo hace todo.** Lo preparas una sola vez. Lleva unos 10 minutos y no cuesta nada.

**Necesitas:** una cuenta de Gmail (mejor la de la propia persona: así los correos salen de ella y las respuestas le llegan a ella) y el ordenador o la tableta donde está Touch to Gaze. Esta parte es más fácil en un ordenador.

**Cómo funciona:** añades un pequeño script a la cuenta de Google de la persona. Cuando elige *Enviar*, la aplicación le entrega el mensaje a ese script, y el script lo envía desde su Gmail. No interviene ninguna otra empresa.

**Conviene saberlo antes de empezar:** por el camino, Google muestra un aviso de que no ha verificado esta aplicación. Es normal, y se [explica más abajo](#aviso), clic a clic.

> **No es para emergencias.** Un correo puede leerse tarde. Para lo urgente, sigue usando *Ayuda*, el timbre o el teléfono.

*En Google, los nombres de los botones pueden variar un poco. Entre paréntesis está el nombre en inglés.*

## 1. La lista de personas

1. Entra en la cuenta de Gmail desde la que saldrán los correos.
2. Abre [sheets.new](https://sheets.new). Aparece una hoja de cálculo de Google vacía. Ponle un nombre, por ejemplo *Mi gente*.
3. Escribe los nombres en la columna A y los correos en la columna B, una persona por fila:

   |   | A | B |
   | --- | --- | --- |
   | 1 | Ana | ana@example.com |
   | 2 | Papá | papa@example.com |

Esos nombres se verán en los botones. **Pon también tu propio correo**, para la primera prueba.

## 2. Pegar el script

1. En Touch to Gaze, elige **Enviar**, después **Preparar el envío**, lee la página y elige **Activar el envío**.
2. Elige **Solo enviar**, o **Enviar y leer** para ver también los correos y las fotos en la aplicación. [Lo que permites con esto](#read) se explica más abajo. Puedes cambiarlo después.
3. Elige **2. Copiar el script**. La aplicación le pone una clave secreta, así que cópialo solo desde la aplicación.
4. En la hoja de Google, abre el menú **Extensiones → Apps Script** (Extensions). Se abre otra pestaña.
5. Borra todo lo que hay en el recuadro grande y pega.
6. Arriba a la izquierda pone *Proyecto sin título* (Untitled project). Haz clic y llámalo **Touch to Gaze**, para reconocerlo en las preguntas de Google.
7. Haz clic en el icono **Guardar** (un disquete pequeño).

## 3. Activarlo

1. Arriba a la derecha, haz clic en **Implementar → Nueva implementación** (Deploy → New deployment).
2. Junto a *Seleccionar tipo*, haz clic en la rueda dentada y elige **App web** o **Aplicación web** (Web app).
3. Pon **Ejecutar como** (Execute as) en **Yo** y el **acceso** (Who has access) en **Cualquier usuario** (Anyone).
4. Haz clic en **Implementar**, después en **Autorizar acceso** (Authorize access), y elige la misma cuenta de Gmail.
5. Ahora llega **el aviso de Google. No te preocupes, es normal**: la parte siguiente te guía clic a clic. Con *Solo enviar*, permites que el script envíe correos y lea solo esta hoja; no puede leer los correos de la persona. Con *Enviar y leer*, Google pide acceso a todo el buzón: [por qué, y qué hace el script con eso](#read).
6. Copia el enlace de **App web**. Termina en `/exec`.

<a name="aviso"></a>

## El aviso de Google: qué significa

En el paso 3, Google muestra una página con una señal de advertencia: **«Google no ha verificado esta aplicación»**. Impresiona. **Pero es normal, y no significa que algo vaya mal.**

**Por qué aparece:** las empresas que ofrecen una aplicación a mucha gente pueden pedir a Google que la revise. Tú no estás instalando la aplicación de una empresa. Estás añadiendo un pequeño script a tu propia cuenta, para tu propia familia. Por eso nadie en Google lo ha revisado, y Google lo dice. Es un buen aviso: protege a quienes un desconocido intenta engañar.

**Por qué aquí puedes seguir:** has copiado el script desde Touch to Gaze, y solo funciona en tu propia cuenta de Google. Cualquiera puede [leer lo que hace](../src/send/gmailScript.gs) (en inglés). No nos envía nada, ni a nosotros ni a otra empresa.

**Cuándo parar:** si *no* has empezado esto por tu cuenta, si el script llegó por correo, mensaje o teléfono en lugar de salir de la aplicación, o si alguien te mete prisa. Para eso sirve el aviso.

| Lo que muestra Google | Lo que haces |
| --- | --- |
| *Elige una cuenta* | Elige la cuenta de Gmail desde la que saldrán los correos. |
| **«Google no ha verificado esta aplicación»** | Abajo a la izquierda, haz clic en las palabras pequeñas **Configuración avanzada** o **Avanzado** (Advanced). (El botón grande para volver atrás detiene la preparación. No se estropea nada: puedes empezar otra vez el paso 3.) |
| *Ir a Touch to Gaze (no seguro)* | Haz clic. «No seguro» quiere decir aquí «no revisado por Google». El nombre es el que tú le has dado al script. |
| *Touch to Gaze quiere acceder a tu cuenta de Google* | Si hay casillas, márcalas todas. Después, **Permitir** o **Continuar** (Allow / Continue). |

**¿Cambias de idea?** Puedes retirar el permiso cuando quieras: [tu cuenta de Google → Aplicaciones y servicios de terceros](https://myaccount.google.com/connections) → *Touch to Gaze* → eliminar. La aplicación deja entonces de enviar.

## 4. Conectar la aplicación

1. En Touch to Gaze, elige **3. Pegar el enlace**. Quizá el navegador pregunte si la aplicación puede leer el portapapeles: permítelo.
2. Aparecen los nombres. Escribe «hola», elige **Enviar**, elígete a ti y **Sí, enviar**.
3. Comprueba que ha llegado el correo. Si está en la carpeta de spam, marca que no lo es.

**¿También en otro dispositivo?** Por ejemplo, si lo preparas en un ordenador y la persona usa una tableta: en la aplicación, elige **Enviar → Personas y ajustes… → Usar también en otro dispositivo**. Eso copia el enlace con la clave. Envíatelo por correo, abre ese correo en el otro dispositivo, copia el enlace, y elige allí **Enviar → Preparar el envío → Activar el envío → 3. Pegar el enlace**. Después borra ese correo.

<a name="read"></a>

## Leer también los correos en la aplicación

Es opcional. Los correos de las personas de la lista aparecen en Touch to Gaze, con letra grande, y sus fotos lo más grandes posible. La persona puede escuchar los correos en voz alta y responder.

**Lo que permites con esto:** Google no tiene un permiso para «solo los correos de estas personas». Por eso el script recibe acceso a todo el buzón, y la pregunta de Google suena inquietante: habla de leer, enviar e incluso eliminar. El script solo pasa correos y fotos de las personas de la hoja, de las últimas dos semanas, y no cambia ni borra nada. [Aquí puedes leerlo](../src/send/gmailReading.gs) (en inglés). Si prefieres no hacerlo, el envío funciona sin esto.

**¿Elegiste *Enviar y leer* en el paso 2?** Entonces no hay que hacer nada más.

**¿Hasta ahora solo envías, o preparaste la lectura antes de que hubiera fotos?** Entonces hay que cambiar el script una vez:

1. En la aplicación, elige **Enviar** (o **Mensajes**) **→ Personas y ajustes…**, y después **Leer también los correos aquí** o **Mostrar también las fotos**. Si la aplicación lo pregunta, elige **Mostrar los correos aquí**. Después elige **2. Copiar el script**.
2. Abre la hoja de Google y **Extensiones → Apps Script**. Borra todo lo que hay en el recuadro grande, pega y haz clic en **Guardar**.
3. Solo si la lectura es nueva: arriba, en la lista de funciones, elige **allowReading** y haz clic en **Ejecutar** (Run). Google vuelve a pedir permiso, con [el mismo aviso](#aviso): aquí también es normal.
4. Haz clic en **Implementar → Gestionar implementaciones** o **Administrar implementaciones** (Manage deployments), y después en el **lápiz**. En **Versión**, elige **Nueva versión** y luego **Implementar**. El enlace sigue siendo el mismo. (No uses aquí *Nueva implementación*: el enlace sería otro.)
5. En la aplicación, elige **3. Probar**. Aparecen los correos.

**Conviene saber**

- La aplicación mira cada 5 minutos mientras está abierta, y enseguida al empezar, cuando vuelve internet y cuando se abre *Mensajes*. Un correo nuevo se ve en el botón *Mensajes*. Nada salta a la pantalla.
- Sin internet, todo lo demás sigue igual. Los correos que ya han llegado se pueden leer hasta que se cierra la aplicación.
- Se leen con la voz del dispositivo, no con la de la persona, para que nadie las confunda.
- Fotos: abre el correo y elige **Ver fotos**. *Ayuda* y *Pausar la mirada* siguen en la pantalla. Otros archivos adjuntos, como los PDF, solo se abren en Gmail.
- Algunas fotos de iPhone (HEIC) y las muy grandes no se pueden mostrar aquí. Se pueden ver en Gmail.
- Una respuesta va solo a quien escribió, no a otros destinatarios.

## Más adelante

- **Añadir o quitar a alguien:** cambia la hoja de Google y, en la aplicación, elige **Enviar → Personas y ajustes… → Leer la lista otra vez**. Nada más.
- **Límite:** una cuenta normal de Gmail puede escribir así a unas 100 personas al día.
- **Mantén en secreto el script y el enlace.** El enlace no sirve de nada sin la clave que está en el script. Quien tenga los dos podría escribir en nombre de la persona a la gente de la hoja y, si la lectura está activada, leer sus correos recientes. Si eso ocurre: en Apps Script, **Implementar → Gestionar implementaciones**, archívala y crea una nueva.
- **Desactivar:** *Enviar → Personas y ajustes… → Desactivar el envío*. Para deshacerlo todo, archiva también la implementación y borra la hoja.

## Si algo no funciona

| Lo que ves | Qué hacer |
| --- | --- |
| *Google no respondió* | El acceso debe estar en **Cualquier usuario** (no «Cualquier usuario con una cuenta de Google»). Cámbialo en **Implementar → Gestionar implementaciones → lápiz**. |
| *Ese no es el enlace de Google* | Copia el enlace de **App web**. Un enlace que termina en `/dev` o empieza con `docs.google.com` es otro. |
| *La lista está vacía* | Nombres en la columna A, correos en la columna B, en la primera hoja del archivo. |
| *En Google todavía está un script anterior* | Copia otra vez el script desde la aplicación, pégalo en lugar del anterior, guarda, y después **Implementar → Gestionar implementaciones → lápiz → Nueva versión → Implementar**. |
| Falta una persona | Busca una errata o un espacio en la dirección. Una dirección por fila. |
| *Gmail no pudo enviar el mensaje* | En Apps Script, **Ejecuciones** (Executions) muestra el motivo. |
| No aparece «Cualquier usuario» | Algunas cuentas de empresa o de escuela no lo permiten. Usa una cuenta normal de Gmail. |
