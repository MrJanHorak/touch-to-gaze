# Preparar los mensajes (para un ayudante)

[Deutsch](EMAIL-SETUP.de.md) · [English](EMAIL-SETUP.md) · [Français](EMAIL-SETUP.fr.md)

Después, la persona podrá enviar por correo lo que escribe, sin ayuda, a la gente que elijan juntos. También podrá leer sus correos y ver sus fotos y vídeos. **Un solo script lo hace todo.** Lo preparas una sola vez. Lleva unos 10 minutos y no cuesta nada.

**Necesitas:** una cuenta de Gmail (mejor la de la propia persona: así los correos salen de ella y las respuestas le llegan a ella) y el ordenador o la tableta donde está Touch to Gaze. Esta parte es más fácil en un ordenador.

**Cómo funciona:** añades un pequeño script a la cuenta de Google de la persona. Cuando envía un mensaje, la aplicación le entrega el mensaje a ese script, y el script lo envía desde su Gmail. Al revés, le pasa a la aplicación los correos nuevos de las personas de tu lista. No interviene ninguna otra empresa.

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

1. En Touch to Gaze, elige **Mensajes**, después **Preparar los mensajes**, lee la página y elige **Activar los mensajes**.
2. Elige **2. Copiar el script**. La aplicación le pone una clave secreta, así que cópialo solo desde la aplicación.
3. En la hoja de Google, abre el menú **Extensiones → Apps Script** (Extensions). Se abre otra pestaña.
4. Borra todo lo que hay en el recuadro grande y pega.
5. Arriba a la izquierda pone *Proyecto sin título* (Untitled project). Haz clic y llámalo **Touch to Gaze**, para reconocerlo en las preguntas de Google.
6. Haz clic en el icono **Guardar** (un disquete pequeño).

## 3. Activarlo

1. Arriba a la derecha, haz clic en **Implementar → Nueva implementación** (Deploy → New deployment).
2. Junto a *Seleccionar tipo*, haz clic en la rueda dentada y elige **App web** o **Aplicación web** (Web app).
3. Pon **Ejecutar como** (Execute as) en **Yo** y el **acceso** (Who has access) en **Cualquier usuario** (Anyone).
4. Haz clic en **Implementar**, después en **Autorizar acceso** (Authorize access), y elige la misma cuenta de Gmail.
5. Ahora llega **el aviso de Google. No te preocupes, es normal**: la parte siguiente te guía clic a clic. Permites que el script envíe correos, lea solo esta hoja y abra el buzón. [Por qué todo el buzón, y qué hace el script con eso](#read).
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

**¿Cambias de idea?** Puedes retirar el permiso cuando quieras: [tu cuenta de Google → Aplicaciones y servicios de terceros](https://myaccount.google.com/connections) → *Touch to Gaze* → eliminar. Los mensajes dejan entonces de funcionar en la aplicación.

## 4. Conectar la aplicación

1. En Touch to Gaze, elige **3. Conectar**. La aplicación usa el enlace que acabas de copiar. Quizá el navegador pregunte si la aplicación puede leer el portapapeles: permítelo.
2. Aparecen los nombres. Escribe «hola», elige **Mensajes**, elígete a ti y **Sí, enviar**.
3. Después de un momento, elige **Leer correos → Buscar correos nuevos**. Aparece tu propio correo. Si no, mira en la carpeta de spam de Gmail y marca que no lo es.

**¿También en otro dispositivo?** Por ejemplo, si lo preparas en un ordenador y la persona usa una tableta: en la aplicación, elige **Mensajes → Personas y ajustes… → Usar también en otro dispositivo**. Eso copia el enlace con la clave. Envíatelo por correo, abre ese correo en el otro dispositivo, copia el enlace, y elige allí **Mensajes → Preparar los mensajes → Activar los mensajes → 3. Conectar**. Después borra ese correo.

<a name="read"></a>

## Lo que el script puede hacer, y lo que hace

Google no tiene un permiso para «solo los correos de estas personas». Por eso el script recibe acceso a todo el buzón, y la pregunta de Google suena inquietante: habla de leer, enviar e incluso eliminar.

El script solo hace esto: envía los mensajes que la persona confirma, a personas de la hoja, y le pasa a la aplicación los correos, fotos y vídeos de esas personas, de las últimas dos semanas. No cambia ni borra nada. [Aquí puedes leerlo](../src/send/gmailScript.gs) (en inglés).

**Conviene saber**

- La aplicación mira cada 5 minutos mientras está abierta, y enseguida al empezar, cuando vuelve internet y cuando se abre *Mensajes*. Un correo nuevo se ve en el botón *Mensajes*. Nada salta a la pantalla.
- Sin internet, todo lo demás sigue igual. Los correos que ya han llegado se pueden leer hasta que se cierra la aplicación.
- Se leen con la voz del dispositivo, no con la de la persona, para que nadie las confunda.
- Fotos y vídeos: abre el correo y elige **Ver fotos** o **Ver vídeo**. *Ayuda* y *Pausar la mirada* siguen en la pantalla. Otros archivos adjuntos, como los PDF, solo se abren en Gmail.
- **Vídeos: los cortos funcionan mejor.** El correo admite unos 25 MB, a menudo solo de 20 a 30 segundos grabados con el móvil. Los más largos se envían como enlace a Google Drive o iCloud, y la aplicación no puede abrirlos. Pide a la familia vídeos cortos.
- Los iPhone guardan las fotos (HEIC) y los vídeos (HEVC) de una forma que algunos dispositivos no pueden mostrar. La aplicación lo dice. Ayuda elegir en el iPhone *Ajustes → Cámara → Formatos → Más compatible*.

## Más adelante

- **Añadir o quitar a alguien:** cambia la hoja de Google y, en la aplicación, elige **Mensajes → Personas y ajustes… → Leer la lista otra vez**. Nada más.
- **Solo enviar, sin mostrar los correos:** *Mensajes → Personas y ajustes… → No mostrar más los correos aquí*.
- **Límite:** una cuenta normal de Gmail puede escribir así a unas 100 personas al día.
- **Mantén en secreto el script y el enlace.** El enlace no sirve de nada sin la clave que está en el script. Quien tenga los dos podría escribir en nombre de la persona a la gente de la hoja y leer sus correos recientes. Si eso ocurre: en Apps Script, **Implementar → Gestionar implementaciones**, archívala y crea una nueva.
- **Desactivar:** *Mensajes → Personas y ajustes… → Desactivar los mensajes*. Para deshacerlo todo, archiva también la implementación y borra la hoja.

<a name="script-mas-nuevo"></a>

## Un script más nuevo

Cuando la aplicación sabe hacer algo nuevo que necesita un script más nuevo, *Mensajes → Personas y ajustes…* muestra **Script más nuevo**. El anterior sigue funcionando hasta entonces. Los pasos son los mismos que al principio, pero más cortos:

1. Elige **Script más nuevo → 2. Copiar el script**.
2. Abre la hoja de Google y **Extensiones → Apps Script**. Borra todo lo que hay en el recuadro grande, pega y haz clic en **Guardar**.
3. Haz clic en **Implementar → Gestionar implementaciones** o **Administrar implementaciones** (Manage deployments), y después en el **lápiz**. En **Versión**, elige **Nueva versión** y luego **Implementar**. El enlace sigue siendo el mismo. (No uses aquí *Nueva implementación*: el enlace sería otro.)
4. En la aplicación, elige **3. Conectar**.

*¿Tu primer script solo sabía enviar?* Antes del paso 3, elige arriba, en la lista de funciones, **allowReading** y haz clic en **Ejecutar** (Run). Google vuelve a pedir permiso, con [el mismo aviso](#aviso).

## Si algo no funciona

| Lo que ves | Qué hacer |
| --- | --- |
| *Google no respondió* | El acceso debe estar en **Cualquier usuario** (no «Cualquier usuario con una cuenta de Google»). Cámbialo en **Implementar → Gestionar implementaciones → lápiz**. |
| *Ese no es el enlace de Google* | Copia el enlace de **App web**. Un enlace que termina en `/dev` o empieza con `docs.google.com` es otro. |
| *La lista está vacía* | Nombres en la columna A, correos en la columna B, en la primera hoja del archivo. |
| *En Google todavía está un script anterior* | [Cambia el script](#script-mas-nuevo). |
| Falta una persona | Busca una errata o un espacio en la dirección. Una dirección por fila. |
| *Gmail no pudo enviar el mensaje* | En Apps Script, **Ejecuciones** (Executions) muestra el motivo. |
| No aparece «Cualquier usuario» | Algunas cuentas de empresa o de escuela no lo permiten. Usa una cuenta normal de Gmail. |
