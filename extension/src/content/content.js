browser.runtime.onMessage.addListener((message) => {
  if (message.type === "REQUEST_CAPTURE") {
    const canvases = [...document.querySelectorAll("canvas")];
    const candidates = canvases
      .map((canvas) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          area: rect.width * rect.height
        };
      })
      .filter((rect) => rect.width > 100 && rect.height > 100)
      .sort((a, b) => b.area - a.area);

    return Promise.resolve({
      ready: candidates.length > 0,
      canvasCount: canvases.length,
      screenRect: candidates[0] ?? null,
      baseWidth: globalThis.GameScreen?.baseWidth ?? 1136,
      baseHeight: globalThis.GameScreen?.baseHeight ?? 640
    });
  }

  return undefined;
});
