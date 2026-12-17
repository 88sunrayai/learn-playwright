(() => {
  const SC = window.Stagecraft;
  SC.levels.push(
    { id: 'start', n: 1, title: 'First steps', blurb: 'What Playwright is, how it talks to browsers, and your first script running end to end. No prior knowledge assumed.' },
    { id: 'craft', n: 2, title: 'Core craft', blurb: 'The four skills everything else rests on: finding elements, acting on them, trusting auto-waiting, and asserting with retries.' },
    { id: 'runner', n: 3, title: 'The test runner', blurb: 'Turn scripts into a test suite: configuration, fixtures, hooks, page objects, and a debugging toolkit that makes failures easy to read.' },
    { id: 'world', n: 4, title: 'Real-world pages', blurb: 'Frames, dialogs, popups, files, login state, network control, API testing and device emulation. The things real apps actually do.' },
    { id: 'expert', n: 5, title: 'Expert practice', blurb: 'Visual and accessibility checks, parallel isolation, CI, a flakiness playbook, what is new in 1.66, AI agents, and a framework blueprint.' },
  );
})();
