/** Read text from a .txt, .pdf or image file. Everything happens in the browser. */
export async function readFile(file, onProgress = () => {}) {
  if (file.type === "application/pdf") return readPdf(file);
  if (file.type.startsWith("image/")) return readImage(file, onProgress);
  if (file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt")) return clean(await file.text());
  throw new Error("Use a text file, a PDF or an image.");
}

const clean = (text) => text.replace(/\s+/g, " ").trim();

async function readPdf(file) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      pages.push(content.items.map((item) => item.str).join(" "));
    }
    return clean(pages.join(" "));
  } finally {
    await task.destroy();
  }
}

async function readImage(file, onProgress) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(["eng", "urd"], 1, {
    logger: (m) => m.status === "recognizing text" && onProgress(Math.round(m.progress * 100)),
  });
  try {
    return clean((await worker.recognize(file)).data.text);
  } finally {
    await worker.terminate();
  }
}
