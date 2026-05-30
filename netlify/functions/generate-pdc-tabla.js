require('dotenv').config();

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: JSON.stringify({ error: 'Método no permitido' }) };
    }

    let formData;
    try {
        ({ formData } = JSON.parse(event.body));
    } catch (e) {
        return { statusCode: 400, body: JSON.stringify({ error: 'JSON inválido' }) };
    }

    try {
        const geminiKeys = [
            process.env.GEMINI_API_KEY_1, process.env.GEMINI_API_KEY_2,
            process.env.GEMINI_API_KEY_3, process.env.GEMINI_API_KEY_4,
            process.env.GEMINI_API_KEY_5, process.env.GEMINI_API_KEY_6
        ].filter(Boolean);

        const groqKeys = [
            process.env.GROQ_API_KEY_1, process.env.GROQ_API_KEY_2,
            process.env.GROQ_API_KEY_3, process.env.GROQ_API_KEY_4,
            process.env.GROQ_API_KEY_5, process.env.GROQ_API_KEY_6,
            process.env.GROQ_API_KEY_7, process.env.GROQ_API_KEY_8
        ].filter(Boolean);

        if (geminiKeys.length === 0 && groqKeys.length === 0) {
            return { statusCode: 500, body: JSON.stringify({ error: 'No hay API Keys configuradas' }) };
        }

        const objNivel = "Conoce, Identifica, Describe, Explica, Interpreta, Comprende, Clasifica, Organiza, Relaciona, Analiza, Compara, Argumenta, Justifica, Infiere, Aplica, Utiliza, Representa, Demuestra, Redacta, Desarrolla";
        const vPractica = "Jugamos, Conversamos, Exploramos, Observamos, Participamos, Narramos, Interpretamos, Modelamos, Realizamos, Construimos, Elaboramos, Recolectamos";
        const vTeoria = "Analizamos, Identificamos, Describimos, Clasificamos, Explicamos, Conceptualizamos, Sistematizamos, Comparamos, Investigamos, Comprendemos";
        const vProduccion = "Exponemos, Dramatizamos, Representamos gráficamente, Interpretamos, Ejecutamos, Demostramos, Elaboramos, Aplicamos, Preparamos, Componemos, Socializamos";

        const areasTexto = (formData.areasDelMes && formData.areasDelMes.length > 0) ? formData.areasDelMes.join(", ") : "(áreas seleccionadas)";

        // Transformar datosSemanales a agrupados por área para facilitar el trabajo de la IA
        const contenidosPorArea = {};
        if (formData.datosSemanales) {
            formData.datosSemanales.forEach(sem => {
                if (sem.filas) {
                    sem.filas.forEach(fila => {
                        if (!contenidosPorArea[fila.area]) contenidosPorArea[fila.area] = [];
                        contenidosPorArea[fila.area].push({
                            semana: sem.semana,
                            contenido: fila.contenido
                        });
                    });
                }
            });
        }
        const areasRegistradas = Object.keys(contenidosPorArea);
        const numeroDeAreas = areasRegistradas.length;
        const listaAreasRegistradas = areasRegistradas.join(", ");

        const mapNombresAreas = {
            "VEyR": "Valores Espiritualidades y Religiones",
            "CyL": "Comunicación y Lenguaje",
            "CS": "Ciencias Sociales",
            "APyV": "Artes Plásticas y Visuales",
            "EFyD": "Educación Física y Deportes",
            "EM": "Educación Musical",
            "CN": "Ciencias Naturales",
            "Mat": "Matemática",
            "TT": "Técnica Tecnológica"
        };

        const instruccionAdaptacion = (formData.categoriaAdaptacion === 'curricular' && formData.tipoAdaptacion) ?
            `
        🔹 ADAPTACIONES CURRICULARES (DIFICULTADES LEVES / REZAGO) - OBLIGATORIO:
        INMEDIATAMENTE DESPUÉS de la tabla principal de esta área, debes generar una SEGUNDA TABLA en Markdown, independiente y separada, exclusiva para las adaptaciones curriculares.
        Estructura obligatoria de esta nueva tabla (1 sola columna y 2 filas):
        | ADAPTACIONES CURRICULARES (DIFICULTADES LEVES / REZAGO): |
        |---|
        | Condición: ${formData.tipoAdaptacion}. <br> - Escribe aquí las actividades de apoyo sugeridas... |
        
        IMPORTANTE: Deja una línea en blanco entre la tabla principal y esta nueva tabla de adaptaciones para asegurar que no se fusionen.
        ` : '';

        const prompts = areasRegistradas.map(area => {
            const contenidoDelArea = { [area]: contenidosPorArea[area] };
            return `Actúa como un experto pedagogo en Educación Primaria. Elabora el desarrollo del Plan de Desarrollo Curricular (PDC) para 2026.
      
        🎯 INSTRUCCIÓN PREVIA DE REVISIÓN Y CORRECCIÓN ORTOGRÁFICA
        Revisa detalladamente toda la información introducida por el usuario y corrige automáticamente cualquier error ortográfico o gramatical.

        ⚠️ ALERTA CRÍTICA DE INTEGRIDAD Y REGLA ABSOLUTA: El JSON de datos adjunto contiene los contenidos para el área de ${mapNombresAreas[area] || area}. 
        DEBES GENERAR LA PLANIFICACIÓN PARA ESTA ÁREA ESPECÍFICA.
        Tu respuesta DEBE contener exactamente 1 título y 1 tabla principal correspondiente a esta área. 
        NO RESUMAS, NO RECORTES Y NO OMITAS NINGUNA INFORMACIÓN REGISTRADA. Mantén el texto original completo de los contenidos, criterios y orientaciones.
        
        Para el Área de Saberes y Conocimientos listada, se deberá presentar la información respetando ESTRICTAMENTE la siguiente secuencia en formato MARKDOWN:

        ## ÁREA DE SABER Y CONOCIMIENTO: ${mapNombresAreas[area] || area}

        Crea una TABLA principal en Markdown de 6 columnas con la siguiente estructura:
        Primera fila (encabezados):
        | Objetivo de aprendizaje | Contenidos | Momentos del proceso formativo | Recursos | Periodos | Criterios de evaluación |

        Filas siguientes:
        Deberás crear una fila ÚNICAMENTE para las semanas que tengan contenidos registrados para ESA área. 
        Columna 1: Objetivo de aprendizaje (ver instrucciones más abajo).
        Columna 2: Mostrar la semana correspondiente junto con el contenido registrado (Ej: "Semana 1:<br>[Contenido]").
        Columna 3: Momentos del proceso formativo de la semana correspondiente.
        Columna 4: Recursos de la semana correspondiente.
        Columna 5: Periodos (debe mostrarse ÚNICAMENTE el número 11).
        Columna 6: Criterios de evaluación (ver instrucciones más abajo).

        ⚠️ LÓGICA DE VISUALIZACIÓN EN LA TABLA:
        El 'Objetivo de aprendizaje' y los 'Criterios de evaluación' deben mostrarse ÚNICAMENTE en la primera semana que se muestre en la tabla. 
        En el resto de las semanas, estas dos celdas (columnas 1 y 6) deben quedar vacías. Recuerda: NO debes incluir filas para semanas sin contenido.
        
        ⚠️ FORMATO OBLIGATORIO DENTRO DE LA TABLA:
        - Dentro de las celdas usa etiquetas HTML <br> para separar líneas o párrafos. NUNCA uses saltos de línea crudos (\\n) que rompan la tabla Markdown.
        - Cada elemento (actividad, recurso) debe iniciar con guion (-).
        - REQUISITO OBLIGATORIO: NO GENERAR IMÁGENES. Entrega solo texto técnico.

        🔹 OBJETIVO DE APRENDIZAJE DEL ÁREA (columna 1):
        Redacta un objetivo mensual único para el área, siguiendo la estructura: VERBO + CONTENIDO + CÓMO + PARA QUÉ. 
        Usa solo uno de estos verbos: ${objNivel}.

        🔹 CONTENIDOS AGRUPADOS PARA ESTA ÁREA (Genera la tabla basándote estrictamente en este JSON):
        ${JSON.stringify(contenidoDelArea, null, 2)}
        
        Dentro de la tabla del área, DEBES crear exactamente una fila por CADA OBJETO (semana) que aparece bajo esa área en el JSON. Revisa el JSON con detalle y asegúrate de imprimir todas las semanas que correspondan. NO resumas, agrupes ni omitas filas. Toda la información registrada debe transcribirse de manera completa y sin recortes.

        🔹 MOMENTOS DEL PROCESO FORMATIVO (columna 3):
        - INSTRUCCIÓN: (Práctica) Redactar 1 o 2 actividades por semana (usar verbos: ${vPractica}).
        - OBLIGATORIO: Integrar en la Práctica de manera semanal un "Plan de lectura" breve, con una duración de 15 minutos por semana. 
        - EJEMPLO: **Plan de lectura** (15 min): Leemos un breve relato sobre los números... (Práctica)
        - INSTRUCCIÓN: (Teoría) Redactar 1 o 2 actividades (usar verbos: ${vTeoria}).
        - INSTRUCCIÓN: (Producción) Redactar 1 o 2 actividades (usar verbos: ${vProduccion}).
        - INSTRUCCIÓN: (Valoración) El estudiante debe reflexionar sobre su propio proceso formativo.
        Al finalizar la redacción de cada momento colocar entre paréntesis (Práctica), (Teoría), (Producción), (Valoración).

        🔹 RECURSOS (columna 4):
        Ej: -Video Proyector<br>-Textos de apoyo

        🔹 CRITERIOS DE EVALUACIÓN (columna 6) (2 indicadores por dimensión):
        SER, SABER, HACER.
        ${instruccionAdaptacion}

        IMPORTANTE Y OBLIGATORIO:
        - Responde ÚNICAMENTE con el título del área (usando ##) y la(s) tabla(s) en formato Markdown. NO escribas NADA FUERA DE LAS TABLAS. No incluyas explicaciones.
        `;
        });

        let contentResponse = '';
        let finalProvider = 'Desconocido';
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                prompts: prompts,
                geminiKeys: geminiKeys
            })
        };
    } catch (error) {
        console.error('[generate-pdc-tabla] Error en generación con IA:', error);
        return {
            statusCode: 500,
            headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Error interno en el servidor', details: error.message })
        };
    }
};
