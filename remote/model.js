/* Local demo transport only. A real transport must be supplied and tested separately.
   This module has no dependency on the DOM, camera, storage, or network. */
(function (exports) {
  'use strict';
  const channels = Object.freeze([
    { id: 1, name: 'Family memories', kind: 'photos' },
    { id: 2, name: 'Family videos', kind: 'videos' },
    { id: 3, name: 'Winter Window', kind: 'living', image: 'thumbs/winter-window.webp' },
    { id: 4, name: 'Lantern Lane', kind: 'living', image: 'thumbs/lantern-lane.webp' },
    { id: 5, name: 'Lakeside Porch', kind: 'living', image: 'thumbs/lakeside-porch.webp' },
    { id: 6, name: 'Ember Bend', kind: 'living', image: 'thumbs/ember-bend.webp' }
  ].map(Object.freeze));
  const minutes = [0, 15, 30, 60, 120];
  function initial(mode = 'disconnected', channel = 3) {
    return { mode, channel, powered: true, paused: false, muted: false, volume: 48, sleep: 0, sleepEndsAt: null, look: 0 };
  }
  function createDemoTransport(clock = Date.now) {
    let state = initial();
    const subscribers = new Set();
    const validChannel = (id) => Number.isInteger(id) && channels.some(c => c.id === id);
    function snapshot() { return Object.freeze({ ...state }); }
    function notify() {
      const copy = snapshot();
      subscribers.forEach(listener => listener(copy));
    }
    function subscribe(listener) {
      subscribers.add(listener);
      listener(snapshot());
      return () => subscribers.delete(listener);
    }
    function startDemo(channel = 3) {
      if (!validChannel(channel)) return false;
      state = initial('demo', channel); notify(); return true;
    }
    function disconnect() {
      state = initial('disconnected', state.channel); notify(); return true;
    }
    function select(channel) {
      if (!state.powered || !validChannel(channel)) return false;
      state.channel = channel; state.paused = false; state.look = 0; return true;
    }
    function send(action, value) {
      // Never let a disconnected UI pretend it controlled a TV.
      if (state.mode !== 'demo') return false;
      if (action !== 'power' && !state.powered) return false;
      switch (action) {
        case 'power':
          state.powered = !state.powered; 
          if (!state.powered) { state.sleep = 0; state.sleepEndsAt = null; }
          break;
        case 'channel': if (!select(value)) return false; break;
        case 'next': if (!select(state.channel % channels.length + 1)) return false; break;
        case 'previous': if (!select((state.channel + channels.length - 2) % channels.length + 1)) return false; break;
        case 'pause': state.paused = !state.paused; break;
        case 'mute': state.muted = !state.muted; break;
        case 'volume':
          if (!Number.isFinite(value) || value < 0 || value > 100) return false;
          state.volume = Math.round(value); break;
        case 'sleep':
          if (!minutes.includes(value)) return false;
          state.sleep = value;
          state.sleepEndsAt = value ? clock() + value * 60 * 1000 : null;
          break;
        case 'look':
          if (channels[state.channel - 1].kind !== 'living' || ![-1, 0, 1].includes(value)) return false;
          state.look = value === 0 ? 0 : Math.max(-2, Math.min(2, state.look + value)); break;
        default: return false;
      }
      notify(); return true;
    }
    function tick() {
      if (state.mode === 'demo' && state.sleepEndsAt !== null && clock() >= state.sleepEndsAt) {
        state.powered = false;
        state.sleep = 0; state.sleepEndsAt = null;
        notify();
      }
    }
    return Object.freeze({ snapshot, subscribe, startDemo, disconnect, send, tick });
  }
  Object.assign(exports, { channels, minutes: Object.freeze(minutes), createDemoTransport });
})(typeof module === 'object' && module.exports ? module.exports : (window.FamilyTVRemoteModel = {}));
