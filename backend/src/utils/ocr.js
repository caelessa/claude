const { createWorker } = require('tesseract.js');

/**
 * Executa OCR (idioma portugues) sobre um buffer de imagem em memoria.
 * Tesseract.js e 100% gratuito e roda localmente (sem chamada a API paga).
 * Trabalhar com buffer (em vez de caminho de arquivo em disco) evita
 * problemas entre sistemas operacionais e dispensa qualquer escrita em
 * disco — importante em plataformas com sistema de arquivos efemero
 * como o Render.
 */
async function runOcr(buffer) {
  let worker;
  try {
    worker = await createWorker('por', 1, {
      logger: (m) => console.log('[tesseract]', m.status, m.progress),
    });
    const { data } = await worker.recognize(buffer);
    return data.text || '';
  } catch (err) {
    console.error('[OCR] Falha ao executar Tesseract.js:', err);
    throw err;
  } finally {
    if (worker) await worker.terminate();
  }
}

function firstMatch(regex, text) {
  const m = text.match(regex);
  return m ? m[1] || m[0] : null;
}

/**
 * Extracao best-effort dos campos do CRLV a partir do texto reconhecido por OCR.
 * O OCR de documentos brasileiros nunca e 100% confiavel: os campos retornados
 * devem sempre ser revisados/editados pelo usuario no formulario antes de salvar.
 */
function parseCrlv(rawText) {
  const text = rawText.replace(/\s+/g, ' ').toUpperCase();

  const plate = firstMatch(/\b([A-Z]{3}[0-9][A-Z0-9][0-9]{2})\b/, text);
  const renavam = firstMatch(/RENAVAM[:\s]*([0-9]{9,11})/, text) || firstMatch(/\b([0-9]{11})\b/, text);
  const chassi = firstMatch(/\b([A-HJ-NPR-Z0-9]{17})\b/, text);
  const anoFabModelo = firstMatch(/\b(20[0-9]{2}\s*\/\s*20[0-9]{2})\b/, text);
  const cor = firstMatch(/COR[:\s]*([A-ZÀ-Ú]+)/, text);
  const marcaModelo = firstMatch(/MARCA\s*\/?\s*MODELO[:\s]*([A-Z0-9 \/\-]+?)(?=\s{2,}|COR|ANO|$)/, text);
  const categoria = firstMatch(/CATEGORIA[:\s]*([A-ZÀ-Ú]+)/, text);

  let manufactureYear = null;
  let modelYear = null;
  if (anoFabModelo) {
    const [fab, modelo] = anoFabModelo.split('/').map((s) => s.trim());
    manufactureYear = fab;
    modelYear = modelo;
  }

  return {
    plate: plate || null,
    renavam: renavam || null,
    chassi: chassi || null,
    manufacture_year: manufactureYear,
    model_year: modelYear,
    color: cor || null,
    brand_model: marcaModelo || null,
    category: categoria || null,
    raw_text: rawText,
  };
}

/**
 * Extracao best-effort dos campos da CNH a partir do texto reconhecido por OCR.
 */
function parseCnh(rawText) {
  const text = rawText.replace(/\s+/g, ' ').toUpperCase();

  const cpf = firstMatch(/\b([0-9]{3}\.?[0-9]{3}\.?[0-9]{3}-?[0-9]{2})\b/, text);
  const registro = firstMatch(/N[ºO°]?\s*REGISTRO[:\s]*([0-9]{9,11})/, text) || firstMatch(/\b([0-9]{11})\b/, text);
  const categoria = firstMatch(/CAT\s*HAB(?:ILITA[ÇC][ÃA]O)?[:\s]*([A-E]{1,2})/, text) || firstMatch(/\bCATEGORIA[:\s]*([A-E]{1,2})\b/, text);
  const validade = firstMatch(/VALIDADE[:\s]*([0-3][0-9]\/[0-1][0-9]\/[0-9]{4})/, text);
  const nascimento = firstMatch(/NASCIMENTO[:\s]*([0-3][0-9]\/[0-1][0-9]\/[0-9]{4})/, text);

  return {
    cpf: cpf || null,
    cnh_number: registro || null,
    cnh_category: categoria || null,
    cnh_expiration: validade || null,
    birth_date: nascimento || null,
    raw_text: rawText,
  };
}

module.exports = { runOcr, parseCrlv, parseCnh };
