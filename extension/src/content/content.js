browser.runtime.onMessage.addListener((message) => {
  if (message.type === "REQUEST_CAPTURE") {
    return Promise.resolve({
      ready: true,
      canvasCount: document.querySelectorAll("canvas").length
    });
  }

  return undefined;
});
