/** Prints the document itself. The browser's own print would capture the app screen instead. */
export function printInBrowser(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.title = 'Orçamento em PDF';
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
    frame.onerror = () => reject(new Error('Could not load the document'));
    frame.onload = () => {
      const view = frame.contentWindow;
      view?.addEventListener('afterprint', () => frame.remove());
      view?.print();
      resolve();
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
