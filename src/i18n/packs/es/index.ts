import type { LanguagePack, Region } from '../types';
import messages from './messages.json';

/*
 * Spanish: Spain, Mexico, United States. FIRST DRAFT, to be checked by native speakers and
 * speech therapists (docs/LANGUAGES.md has the checklist).
 *
 * Boards never need tú or usted. Elsewhere tú comes first and usted is one tile away (D-031).
 * [cansado|cansada] follows the person's own gender. Questions keep their ¿, as nothing else
 * tells "¿Puedes venir?" from "Puedes venir" when it is spoken.
 */

const KEYS: Region['keys'] = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm,.?'];
/** Shared by Mexico and Spanish in the United States. Whole phrases first, then single words. */
const AMERICAS: NonNullable<Region['swaps']> = [
  ['Te echo de menos', 'Te extraño'],
  ['Te he echado de menos', 'Te extrañé'],
  // What happened today: "¿Cómo te fue?", where Spain says "¿Cómo te ha ido?".
  ['Cómo te ha ido', 'Cómo te fue'],
  ['cómo te ha ido', 'cómo te fue'],
  ['Qué has hecho', 'Qué hiciste'],
  ['Lo has hecho', 'Lo hiciste'],
  ['Me has entendido', 'Me entendiste'],
  ['Me ha entendido', 'Me entendió'],
  ['Te he oído', 'Te oí'],
  ['Me has alegrado', 'Me alegraste'],
  ['Eso me ha dolido', 'Eso me dolió'],
  ['Ya has comido', 'Ya comiste'],
  ['Quién ha llamado', 'Quién llamó'],
  ['No se ha podido', 'No se pudo'],
  ['no se ha podido', 'no se pudo'],
  ['No se han podido', 'No se pudieron'],
  ['echaría en falta', 'extrañaría'],
  ['Enciende', 'Prende'],
  ['Encienda', 'Prenda'],
  ['encender la tele', 'prender la tele'],
  ['ratón', 'mouse'],
  ['las gafas', 'los lentes'],
  ['mis gafas', 'mis lentes'],
  ['gafas', 'lentes'],
  ['Cuidaos', 'Cuídense'],
  ['móvil', 'celular'],
  ['manta', 'cobija'],
  ['enfadado', 'enojado'],
  ['enfadada', 'enojada'],
  ['ascensor', 'elevador'],
  ['zumo', 'jugo'],
  ['Que aproveche', 'Buen provecho'],
  ['Vale', 'Está bien'],
  ['vídeos', 'videos'],
  ['vídeo', 'video'],
  ['Vídeo', 'Video'],
];

const pack: LanguagePack = {
  code: 'es',
  messages,
  address: { familiar: 'tú', polite: 'usted' },
  gendered: true,
  regions: {
    'es-ES': { keys: KEYS, extra: 'áéíóú' },
    'es-MX': { keys: KEYS, extra: 'áéíóú', swaps: AMERICAS },
    'es-US': { keys: KEYS, extra: 'áéíóú', swaps: AMERICAS },
  },
  care: {
    yes: 'Sí',
    no: 'No',
    help: ['Ayuda', 'Necesito ayuda ahora mismo, por favor.'],
    suction: ['Aspiración', 'Necesito una aspiración, por favor.'],
    pain: ['Dolor', 'Tengo dolor.'],
    reposition: ['Postura', 'Necesito cambiar de postura, por favor.'],
    water: ['Agua', 'Quiero un poco de agua, por favor.'],
    breathe: ['Me falta aire', 'Me cuesta respirar.'],
    'hot-cold': ['Calor / frío', 'Tengo demasiado calor o demasiado frío.'],
    toilet: ['Baño', 'Necesito ir al baño.'],
    wait: ['Un momento', 'Un momento, por favor, estoy escribiendo.'],
    family: 'Familia…',
    thanks: 'Gracias',
    love: 'Te quiero',
    snooze: 'Pausar mirada',
    speak: 'Hablar',
  },
  family: {
    'f-yes': 'Sí',
    'f-no': 'No',
    'f-love': 'Te quiero',
    'f-proud': 'Estoy [orgulloso|orgullosa] de ti',
    'f-day': '¿Cómo te ha ido hoy?',
    'f-tired': ['Estoy [cansado|cansada]', 'Estoy [cansado|cansada]. ¿Hablamos más tarde?'],
    'f-laugh': ['Risa', '¡Ja, ja!'],
    'f-sit': ['Ven a mi lado', 'Ven, siéntate a mi lado.'],
    'f-funny': 'Qué gracioso',
    'f-miss': 'Te he echado de menos',
    'f-tv': ['Tele / música', '¿Puedes poner la tele o algo de música?'],
    'f-back': 'Atrás',
    'f-goodnight': 'Buenas noches',
    'f-wait': ['Un momento', 'Un momento, por favor, estoy escribiendo.'],
    'f-snooze': 'Pausar mirada',
    'f-speak': 'Hablar',
  },
  phrases: [
    // Needs
    'Necesito agua', 'Necesito ayuda', 'Necesito una aspiración', 'Necesito ir al baño', 'Necesito mis gafas', 'Necesito mis medicinas', 'Necesito descansar', 'Necesito un pañuelo', 'Necesito mi móvil', 'Necesito una manta',
    'Necesito más aire', 'Necesito cambiar de postura', 'Necesito toser', 'Necesito al médico', 'Tengo dolor', 'Tengo hambre', 'Tengo sed', 'Tengo miedo', 'Tengo calor', 'Tengo frío', 'Tengo sueño', 'Tengo un calambre', 'Tengo náuseas',
    'Me duele la cabeza', 'Me duele la espalda', 'Me duele el cuello', 'Me duelen las piernas', 'Me cuesta respirar', 'Me pica la nariz', 'Me siento mejor', 'Me siento mal', 'Me siento [mareado|mareada]', 'Estoy [cansado|cansada]', 'Estoy bien', 'Estoy [cómodo|cómoda]', 'Estoy [incómodo|incómoda]',
    'Tengo la boca seca', 'Tengo los ojos secos', 'Tengo el brazo mal puesto', 'La mascarilla no está bien puesta',
    '{Espera|Espere} un momento', '{Para|Pare}, por favor', '{Ayúdame|Ayúdeme}', 'Despacio, por favor', 'Con cuidado, por favor', '{Llama|Llame} al médico', '{Llama|Llame} a la enfermera', '{Levántame|Levánteme} la cabeza', '{Sube|Suba} el respaldo de la cama', '{Baja|Baje} el respaldo de la cama', '{Colócame|Colóqueme} la almohada',
    '{Cierra|Cierre} la puerta', '{Abre|Abra} la ventana', '{Cierra|Cierre} la ventana', '{Apaga|Apague} la luz', '{Enciende|Encienda} la luz', '{Ráscame|Rásqueme} la nariz', '{Límpiame|Límpieme} los ojos', '{Límpiame|Límpieme} la boca', '{Muéveme|Muévame} el brazo', '{Muéveme|Muévame} las piernas', '{Límpiame|Límpieme} las gafas', '{Ponme|Póngame} las gafas', '{Quítame|Quíteme} las gafas',
    '¿{Puedes|Puede} ayudarme?', '¿{Puedes|Puede} venir?', '¿{Puedes|Puede} encender la tele?', '¿{Puedes|Puede} apagar la tele?', '¿{Puedes|Puede} subir el volumen?', '¿{Puedes|Puede} bajar el volumen?', '¿{Puedes|Puede} poner música?', '¿{Puedes|Puede} leerme esto?', '¿{Puedes quedarte|Puede quedarse} conmigo?', '¿{Puedes|Puede} llamar a mi familia?', '¿{Puedes|Puede} revisar la sonda?', '¿{Puedes|Puede} colocarme la mascarilla?', '¿{Puedes|Puede} cargar el aparato?', '¿{Puedes|Puede} repetirlo?', '¿{Puedes|Puede} hablar más despacio?',
    // Social
    'Te quiero', 'Te quiero mucho', 'Yo también te quiero', 'Gracias', 'Muchas gracias', 'Gracias por {tu|su} ayuda', 'Gracias por estar aquí', 'De nada', 'Hola', 'Buenos días', 'Buenas tardes', 'Buenas noches', 'Que duermas bien', 'Que {tengas|tenga} un buen día', 'Adiós', 'Hasta mañana', 'Hasta luego', 'Hasta pronto', '¿Cómo {estás|está}?', '¿Cómo te ha ido hoy?', '¿Cómo están los niños?',
    'Te echo de menos', 'Te he echado de menos', 'Estoy [orgulloso|orgullosa] de ti', 'Me alegro de que {hayas|haya} venido', 'Qué gracioso', 'Qué buena noticia', 'Siéntate a mi lado', 'Cuéntame cómo te ha ido', '¿Qué hay de nuevo?', '¿Qué has hecho hoy?', '¿Qué hora es?', '¿Qué hay de cenar?', '¿Quién viene hoy?', '¿Cuándo es mi cita?', '¿Dónde están mis gafas?', '¿Salimos hoy?',
    // Conversation repair
    'Sí', 'No', 'Quizás', 'No sé', 'No estoy [seguro|segura]', 'Estoy de acuerdo', 'No estoy de acuerdo', 'No es lo que quería decir', '{Déjame|Déjeme} terminar', '{Dame|Deme} un momento', 'Quiero decir algo', 'Todavía estoy escribiendo', 'Me {has|ha} entendido bien', 'Me {has|ha} entendido mal', 'Ahora no', 'Todavía no', 'Más tarde', 'Casi', 'Exacto', 'No importa',
    'Quiero salir', 'Quiero ver la tele', 'Quiero escuchar música', 'Quiero ir a la cama', 'Quiero levantarme', 'Quiero sentarme', 'Quiero estar [solo|sola]', 'Quiero hablar {contigo|con usted}', 'Me gustaría tomar un té', 'Me gustaría tomar un café', 'Me gustaría un helado', 'Me gustaría descansar ahora', 'Lo voy a pensar', 'No {te preocupes|se preocupe}', 'No {toques|toque} eso',
  ],
  words: (
    'yo tú él ella usted nosotros ellos me te se le lo la los las un una unos el de del y o pero no sí por favor gracias hola adiós ' +
    'es está estoy soy estás son era fue hay he ha tengo tiene tienes puedo puede puedes quiero quiere quieres necesito voy va vamos ven hacer decir ver oír comer beber dormir ' +
    'a al en con sin para por desde hasta sobre que qué quién cómo dónde cuándo cuánto porque si también muy más menos mucho poco bien mal aquí ahí ya ahora hoy mañana ayer luego pronto siempre nunca todavía ' +
    'todo nada algo alguien nadie bueno buena mejor peor calor frío cansado cansada dolor ayuda agua baño cama silla sillón almohada manta gafas teléfono móvil tele música ' +
    'familia mujer marido esposa esposo hija hijo mamá papá madre padre abuela abuelo hermana hermano amigo amiga amigos niños nietos médico enfermera cuidadora fisioterapeuta mascarilla aspiración postura girar levantar sentar acostar ' +
    'brazo brazos pierna piernas espalda cuello cabeza ojos boca nariz pie pies mano manos mañana tarde noche día semana hambre sed té café zumo desayuno comida cena fuera dentro casa habitación puerta ventana luz ' +
    'abrir cerrar encender apagar limpiar rascar cita visita olvidar entender perdón gracioso genial maravilloso feliz contento contenta triste enfadado enfadada orgulloso orgullosa amor'
  ).split(' '),
  say: {
    essentials: [
      ['Sí', 'Como lo dices más a menudo. Para un «¡Sí!» más firme, usa «Tus propias palabras».'], ['No', 'Como lo dices más a menudo. Un «¡No!» más firme puede venir después.'],
      ['Quizás'], ['No sé'], ['Por favor'], ['Gracias'], ['Muchas gracias'], ['De nada'], ['Perdón'], ['Vale'], ['Claro que sí'], ['Ahora no'], ['Más tarde'], ['Espera'], ['Para'], ['Eso es'], ['No es eso'], ['No importa'], ['Estoy bien'], ['No estoy [seguro|segura]'], ['Otra vez, por favor'], ['Ya está'],
    ],
    needs: [
      ['Necesito ayuda', undefined, ['Necesito ayuda ahora mismo, por favor', 'Ayuda']], ['Ven, por favor'], ['Te necesito ahora', 'Dilo con urgencia.'], ['Tengo dolor', undefined, ['Dolor']],
      ['Me cuesta respirar', 'Como lo dirías si pasara de verdad.', ['Me falta aire']], ['Necesito una aspiración', undefined, ['Necesito una aspiración, por favor', 'Aspiración']], ['Quiero un poco de agua', undefined, ['Quiero un poco de agua, por favor', 'Agua']],
      ['Tengo sed'], ['Tengo hambre'], ['Necesito ir al baño', undefined, ['Baño']], ['Necesito cambiar de postura', undefined, ['Necesito cambiar de postura, por favor', 'Postura']], ['{Levántame|Levánteme} la cabeza'], ['{Muéveme|Muévame} el brazo'], ['{Muéveme|Muévame} las piernas'], ['Estoy [incómodo|incómoda]'],
      ['Tengo mucho calor'], ['Tengo mucho frío'], ['Tengo demasiado calor o demasiado frío', 'Para el botón «Calor / frío».', ['Calor / frío']], ['{Tápame|Tápeme}'], ['{Quítame|Quíteme} la manta'], ['Me pica la nariz'], ['{Ráscame|Rásqueme} la espalda'], ['{Límpiame|Límpieme} los ojos'], ['Tengo los ojos secos'], ['{Límpiame|Límpieme} la boca'],
      ['Necesito mis medicinas'], ['{Apaga|Apague} la luz'], ['{Enciende|Encienda} la luz'], ['{Abre|Abra} la ventana'], ['{Cierra|Cierre} la puerta'], ['Quiero sentarme'], ['Quiero acostarme'], ['Estoy [cansado|cansada]', undefined, ['Estoy [cansado|cansada]. ¿Hablamos más tarde?']], ['Quiero descansar'], ['Quiero dormir'],
      ['{Llama|Llame} a la enfermera'], ['{Llama|Llame} al médico'], ['{Revisa|Revise} la mascarilla'], ['La mascarilla pierde aire'], ['{Colócame|Colóqueme} la almohada'], ['{Carga|Cargue} el aparato'],
    ],
    love: [
      ['Te quiero', 'A la persona a la que más se lo dices. Con un nombre, usa «Tus propias palabras».'], ['Te amo'], ['Yo también te quiero'], ['Te quiero muchísimo'], ['Estoy [orgulloso|orgullosa] de ti'], ['Estoy muy [orgulloso|orgullosa] de ti'], ['Te echo de menos'], ['Te he echado de menos'], ['Ven, siéntate a mi lado', undefined, ['Ven a mi lado']], ['Me alegro de que estés aquí'],
      ['Gracias por cuidarme'], ['Me haces feliz'], ['Eres un cielo'], ['Ven, dame un abrazo'], ['Dame un beso'], ['Que sueñes con los angelitos'], ['Buenas noches, que descanses'], ['Pienso en ti'], ['Cuidaos mucho'], ['No te preocupes por mí'], ['Vamos a estar bien'], ['Lo has hecho muy bien'], ['Creo en ti'],
    ],
    reactions: [
      ['¿De verdad?'], ['Vaya'], ['Ay, no'], ['Madre mía'], ['Qué bien'], ['Qué gracioso'], ['Qué interesante'], ['Me alegro por ti'], ['Felicidades'], ['No me digas'], ['Estás de broma'], ['Estoy de acuerdo'], ['No estoy de acuerdo'], ['Exacto'], ['Por supuesto'], ['Yo también'], ['Yo tampoco'], ['Bueno, está bien'], ['Buena idea'], ['Genial'], ['Ay'], ['Uf'], ['Muy bien'], ['Buena suerte'], ['Ojalá'],
    ],
    sounds: [
      ['(una risa)', 'Tu risa de verdad. Piensa en algo gracioso, o pide a alguien que te haga reír.', ['¡Ja, ja!', 'Risa']], ['(una carcajada)'], ['(una risita)'], ['(un suspiro)'], ['(ajá, de acuerdo)'], ['(m-m, no)'], ['(mmm, pensando)'], ['(¡oh!, de asombro)'], ['(ay, qué bonito)'], ['(uf)'], ['(chis)'], ['(un bostezo)'], ['(tararear una canción que le gusta)'], ['(carraspear para llamar la atención)'], ['(un beso al aire)'],
    ],
    greetings: [
      ['Hola'], ['Buenos días'], ['Buenas tardes'], ['Buenas noches'], ['Qué bien que ya estás en casa'], ['Pasa'], ['Pase, por favor'], ['Me alegro de que {hayas|haya} venido'], ['¿Qué tal?'], ['¿Cómo {estás|está}?'], ['¿Cómo te ha ido hoy?'], ['Adiós'], ['Hasta pronto'], ['Hasta mañana'], ['Cuídate'], ['Buen viaje'], ['Gracias por {venir|venir a verme}'], ['Que {tengas|tenga} un buen día'],
    ],
    feelings: [
      ['Estoy feliz'], ['Estoy triste'], ['Estoy [enfadado|enfadada]'], ['Estoy [frustrado|frustrada]'], ['Estoy [preocupado|preocupada]'], ['Tengo miedo'], ['Me aburro'], ['Me siento [solo|sola]'], ['Qué ilusión'], ['Me siento mejor'], ['Hoy me siento peor'], ['Hoy tengo un mal día'], ['Hoy tengo un buen día'], ['Necesito un momento'], ['Me gustaría estar un rato [solo|sola]'], ['Quédate conmigo'], ['Estoy [agradecido|agradecida]'], ['Estoy bien, de verdad'], ['Eso me ha dolido'], ['Me has alegrado el día'],
    ],
    body: [
      ['Me duele aquí'], ['Me duele mucho'], ['Me duele un poco'], ['Me duele la cabeza'], ['Me duele la espalda'], ['Me duele el cuello'], ['Tengo un calambre'], ['Me duelen las piernas'], ['Tengo náuseas'], ['Me siento [mareado|mareada]'], ['Me siento débil'], ['Me falta el aire'], ['Necesito toser'], ['Me estoy ahogando', 'Dilo con urgencia.'], ['No puedo tragar'], ['Tengo la boca seca'], ['Me pica'], ['Así está mejor'], ['Un poco más arriba'], ['Un poco más abajo'], ['Un poco más a la izquierda'], ['Un poco más a la derecha'], ['Justo ahí'], ['Estoy [cómodo|cómoda]'],
    ],
    conversation: [
      ['Un momento, estoy escribiendo', undefined, ['Un momento, por favor, estoy escribiendo', 'Un momento']], ['Déjame terminar'], ['No he terminado'], ['Quiero decir algo'], ['No es lo que quería decir'], ['Me has entendido mal'], ['Sí, eso quería decir'], ['Pregúntame algo de sí o no'], ['¿Puedes repetirlo?'], ['Habla más despacio'], ['No contestes por mí'], ['Mírame cuando me hablas'], ['Te oigo bien'], ['Lo entiendo todo'], ['¿Cambiamos de tema?'], ['Luego seguimos hablando'], ['¿Tú qué piensas?'], ['Cuéntame más'], ['¿Te acuerdas?'], ['Por cierto'],
    ],
    humour: [
      ['Es broma'], ['Muy gracioso'], ['Te he oído'], ['Ya te lo dije'], ['Sí, claro'], ['No está mal, ¿eh?'], ['Yo no he dicho nada'], ['Soy [lento, no sordo|lenta, no sorda]'], ['No me voy a escapar'], ['Esto hay que celebrarlo'], ['Aquí sigo mandando yo'], ['Eso es muy tuyo'],
    ],
    questions: [
      ['¿Qué hora es?'], ['¿Qué día es hoy?'], ['¿Quién viene hoy?'], ['¿Qué hay de comer?'], ['¿Cuándo vuelves a casa?'], ['¿Dónde estás?'], ['¿Qué pasa?'], ['¿Estás bien?'], ['¿Ya has comido?'], ['¿Qué tiempo hace?'], ['¿Qué hacemos hoy?'], ['¿Me ayudas?'], ['¿Qué ponen en la tele?'], ['¿Quién ha llamado?'], ['¿Por qué?'],
    ],
    helpers: [
      ['Primero {dime|dígame} qué {vas|va} a hacer'], ['Despacio, por favor'], ['Con cuidado, por favor'], ['Para, me duele'], ['{Sujétame|Sujéteme} la cabeza'], ['Primero las piernas y luego el cuerpo'], ['{Ponme|Póngame} la mano plana'], ['{Mira|Mire} que el timbre esté a mi alcance'], ['{Pon|Ponga} la pantalla donde yo la vea'], ['{Ponme|Póngame} las gafas'], ['{Deja|Deje} la puerta abierta'], ['Así está bien, gracias'], ['Gracias, lo {haces|hace} muy bien'],
    ],
    phone: [
      ['Hola, hablo con ayuda de un aparato. Le pido un poco de paciencia.', 'Para llamadas a personas que no conoces.'], ['No cuelgue, por favor'], ['Necesito un poco más de tiempo para contestar'], ['Un momento, llamo a alguien'], ['¿Puede llamar más tarde?'], ['Mándeme un correo, por favor'], ['¿Quién es?'], ['Pase, por favor'], ['Deje el paquete en la puerta'], ['No, gracias, no me interesa'],
    ],
    outings: [
      ['Una mesa para dos, por favor'], ['Me gustaría tomar un café'], ['La cuenta, por favor'], ['¿Dónde está el baño?'], ['¿Hay una entrada sin escalones?'], ['¿Dónde está el ascensor?'], ['¿Me puede ayudar?'], ['¿Cuánto cuesta?'], ['Solo estoy mirando'], ['Tengo una cita'], ['Hábleme directamente a mí, por favor'], ['¿Nos vamos a casa?'], ['Qué bonito es esto'],
    ],
    occasions: [
      ['Feliz cumpleaños'], ['Muchas felicidades'], ['Feliz Navidad'], ['Feliz Año Nuevo'], ['Felices Reyes', 'Para el 6 de enero.'], ['Felices Pascuas'], ['Feliz aniversario'], ['Feliz Día de la Madre'], ['Salud', 'Para brindar.'], ['Que aproveche'], ['Que te mejores'], ['Le acompaño en el sentimiento'], ['Felices vacaciones'], ['Buen viaje'],
    ],
  },
  yours: {
    names: [['El nombre de tu pareja'], ['Los nombres de tus hijos, uno por uno'], ['Los nombres de tus nietos, uno por uno'], ['Los apodos que solo tú usas'], ['Tu propio nombre', 'Por ejemplo: «Me llamo…»'], ['Los nombres de tus amigos'], ['El nombre de tu mascota', 'Como tú la llamas.'], ['Los nombres de quienes te cuidan'], ['Tu ciudad y tu dirección']],
    humour: [['Tu dicho favorito'], ['Lo que dice tu familia cuando te imita'], ['Un chiste que siempre cuentas'], ['Cómo le tomas el pelo a alguien'], ['Cómo te quejas con cariño'], ['Una frase con tu acento y las palabras de tu tierra', 'Ninguna voz artificial lo hace tan bien como tú.']],
    love: [['«Te quiero» con cada nombre, uno por uno'], ['Lo que dices a tus hijos antes de dormir'], ['Algo que te encanta de tu pareja']],
    feelings: [['Lo que dices cuando estás muy [contento|contenta]'], ['Lo que dices cuando ya no puedes más']],
    greetings: [['Cómo contestas al teléfono'], ['Cómo saludas a tu mejor amigo o amiga'], ['El saludo de tu tierra']],
    occasions: [['Una felicitación de cumpleaños para cada persona, con su nombre'], ['Unas palabras para una boda'], ['Tu brindis'], ['Lo que dices en Nochebuena'], ['Una bendición antes de comer']],
    legacy: [['Cómo conociste al amor de tu vida'], ['Un recuerdo de tu infancia'], ['El mejor consejo que te han dado'], ['Lo que deseas a tus hijos o nietos'], ['De qué te sientes [orgulloso|orgullosa]'], ['Una receta de la familia, como tú la explicas'], ['Un cuento para dormir'], ['Unas palabras para un día difícil'], ['Gracias a las personas que te importan'], ['Una oración, un poema o una bendición importante para ti']],
  },
  quadrants: ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz.?'],
  zones: 'eaosnridltcumpbgvyqhófízjáéñxúkw.?,',
};

export default pack;
