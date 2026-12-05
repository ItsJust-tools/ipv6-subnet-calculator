import '@testing-library/jest-dom/vitest';

// Prevent jsdom navigation errors from anchor clicks in export tests
const originalClick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
  if (this.href?.startsWith('blob:')) {
    return;
  }
  return originalClick.call(this);
};

// jsdom does not implement URL.createObjectURL/revokeObjectURL. In vitest 4 the
// global polyfill accepted jsdom Blobs; vitest 5 delegates to Node's
// implementation, which expects Node Blob internals and throws for jsdom 31's
// spec-compliant Blob. The tests stub the image pipeline anyway, so provide a
// hermetic object-URL stub that works for any Blob.
let objectUrlCounter = 0;
URL.createObjectURL = (blob: Blob): string => {
  objectUrlCounter += 1;
  return `blob:mock-${objectUrlCounter}-${(blob as { type?: string }).type ?? ''}`;
};
URL.revokeObjectURL = (_url: string): void => {};

if (!Blob.prototype.text) {
  Object.defineProperty(Blob.prototype, 'text', {
    value: function text(this: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    },
    writable: true,
    configurable: true,
  });
}
