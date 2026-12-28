export function getSvgExportDimensions(svgElement: SVGSVGElement): {
  width: number;
  height: number;
} {
  const vb = svgElement.viewBox?.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) {
    const scale = 1920 / vb.width;
    return {
      width: 1920,
      height: Math.round(vb.height * scale),
    };
  }
  return { width: 1920, height: 1080 };
}

export function buildExportableSvgString(svgElement: SVGSVGElement): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  const { width, height } = getSvgExportDimensions(svgElement);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  // Reveal static export-only label layer and hide interactive-only rings
  clone.querySelectorAll('[data-export-only="true"]').forEach((node) => {
    node.removeAttribute('display');
    (node as HTMLElement).style.display = 'inline';
  });
  clone.querySelectorAll('[data-screen-only="true"]').forEach((node) => {
    node.remove();
  });

  const serializer = new XMLSerializer();
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
}

export function downloadDiagramSvg(
  svgElement: SVGSVGElement,
  filename = 'ilustrasi-pengujian-meter-air.svg'
): void {
  const svgMarkup = buildExportableSvgString(svgElement);
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadDiagramPng(
  svgElement: SVGSVGElement,
  filename = 'ilustrasi-pengujian-meter-air.png'
): Promise<void> {
  return new Promise((resolve, reject) => {
    const { width, height } = getSvgExportDimensions(svgElement);
    const svgMarkup = buildExportableSvgString(svgElement);
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          reject(new Error('PNG encoding failed'));
          return;
        }
        const pngUrl = URL.createObjectURL(pngBlob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(pngUrl);
        resolve();
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG into image for PNG export'));
    };

    img.src = url;
  });
}
