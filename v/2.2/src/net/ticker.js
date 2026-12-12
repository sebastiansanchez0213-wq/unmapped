// Runs in a worker: a timer that browsers do not slow down when the tab is hidden.
setInterval(() => postMessage(0), 20);
