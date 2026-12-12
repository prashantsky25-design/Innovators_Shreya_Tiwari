import { parentPort, workerData } from 'node:worker_threads';
import { unzipSync, strFromU8 } from 'fflate';

async function extractText(data: Uint8Array, extension: string) {
  if (extension === '.pdf') {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const task = getDocument({ data, useSystemFonts: false, useWorkerFetch: false });
    try {
      const doc = await task.promise;
      const text: { page: number; text: string }[] = [];
      for (let page = 1; page <= Math.min(20, doc.numPages); page++) {
        const content = await (await doc.getPage(page)).getTextContent();
        text.push({ page, text: content.items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').slice(0, 10000) });
      }
      return text;
    } finally {
      await task.destroy();
    }
  }
  if (extension === '.pptx') {
    let total = 0;
    const slides = unzipSync(data, { filter: (file) => {
      if (!/^ppt\/slides\/slide(?:[1-9]|1\d|20)\.xml$/.test(file.name)) return false;
      total += file.originalSize;
      if (total > 2_000_000) throw new Error('Slide text extraction limit exceeded.');
      return true;
    } });
    return Object.entries(slides).map(([name, bytes]) => ({
      page: Number(name.match(/slide(\d+)\.xml$/)?.[1]),
      text: Array.from(strFromU8(bytes).matchAll(/<a:t(?:\s[^>]*)?>([^<]*)<\/a:t>/g), (match) => match[1])
        .join(' ').replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => ({
          '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'",
        })[entity]).slice(0, 10000),
    }));
  }
  throw new Error('Legacy .ppt requires manual review.');
}

const input = workerData as { data: Uint8Array; extension: string };
void extractText(input.data, input.extension)
  .then((pages) => parentPort.postMessage({ pages }))
  .catch((error) => parentPort.postMessage({ error: error.message }));
