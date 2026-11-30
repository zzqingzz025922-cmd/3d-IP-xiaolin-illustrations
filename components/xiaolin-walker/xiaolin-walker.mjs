import { advanceGait, matchGaitPhase, readGait } from './motion.mjs';

const DEFAULT_ASSETS = new URL('./assets/', import.meta.url);
const emptyGait = () => ({ speed: 0, walking: false, phase: 0, rate: 0 });
const BaseElement = globalThis.HTMLElement ?? class {};

/** 小林走动组件。独立运行或由 controlled 宿主提供时钟。 */
export class XiaolinWalker extends BaseElement {
  static observedAttributes = ['controlled'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host { display:block; position:relative; width:240px; height:320px; pointer-events:none; }
        @media(max-width:640px) { :host { width:180px; height:240px; } }
        #character { width:100%; height:100%; transform-origin:50% 100%; }
        #sprite, #poster { display:block; width:100%; height:100%; object-fit:contain; }
        #sprite { background-repeat:no-repeat; }
        [hidden] { display:none!important; }
      </style>
      <div id="character" aria-hidden="true"><div id="sprite" hidden></div><img id="poster" alt="" hidden></div>`;
    this._character = this.shadowRoot.querySelector('#character');
    this._sprite = this.shadowRoot.querySelector('#sprite');
    this._poster = this.shadowRoot.querySelector('#poster');
    this._media = { walk: null, jog: null };
    this._errors = { walk: false, jog: false };
    this._gait = emptyGait();
    this._activeGait = null;
    this._motion = { action: 'idle', speed: 32, direction: 'right', forceActive: true };
    this._facing = 'right';
    this._ready = false;
    this._paused = false;
    this._visible = true;
    this._focused = true;
    this._reduced = false;
    this._frame = 0;
    this._animated = false;
    this._raf = 0;
    this._lastTime = 0;
    this._version = 0;
    this._width = 240;
    this._height = 320;
    this._configured = false;
    this._tick = now => {
      this._raf = 0;
      if (!this._canRun()) { this._lastTime = 0; return; }
      const dt = this._lastTime ? Math.min((now - this._lastTime) / 1000, .04) : 1 / 60;
      this._lastTime = now;
      this.advanceMotion(this._motion, dt);
      this._schedule();
    };
  }

  connectedCallback() {
    this._lifecycle?.abort();
    this._lifecycle = new AbortController();
    const signal = this._lifecycle.signal;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this._reduced = reduced.matches;
    reduced.addEventListener('change', event => {
      this._reduced = event.matches;
      if (this._reduced) this._resetPose();
      this.renderMotion();
      this._syncClock();
    }, { signal });
    const sync = () => this._syncClock();
    document.addEventListener('visibilitychange', sync, { signal });
    window.addEventListener('blur', () => { this._focused = false; sync(); }, { signal });
    window.addEventListener('focus', () => { this._focused = true; sync(); }, { signal });
    this._focused = true;
    this._resizeObserver = new ResizeObserver(() => this._measure());
    this._resizeObserver.observe(this);
    this._intersectionObserver = new IntersectionObserver(entries => {
      this._visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    this._intersectionObserver.observe(this);
    this._measure();
    if (this._reduced) this._resetPose();
    if (!this._ready && !this._loading) {
      if (this._configured) this.configure(this._spec, this._assetBase);
      else if (!this.hasAttribute('manual-load')) this.load();
    }
    this.renderMotion();
    this._syncClock();
  }

  disconnectedCallback() {
    this._lifecycle?.abort();
    this._resizeObserver?.disconnect();
    this._intersectionObserver?.disconnect();
    this._stopClock();
    this._abort?.abort();
    this._version++;
    this._loading = false;
  }

  attributeChangedCallback() { this._syncClock(); }

  _beginLoad() {
    this._abort?.abort();
    this._abort = new AbortController();
    const version = ++this._version;
    this._loading = true;
    this._ready = false;
    this._media = { walk: null, jog: null };
    this._errors = { walk: false, jog: false };
    this._resetPose();
    this._stopClock();
    this.renderMotion();
    return { version, signal: this._abort.signal };
  }

  async load(url = new URL('character.json', DEFAULT_ASSETS)) {
    const context = this._beginLoad();
    try {
      const manifestURL = new URL(url, document.baseURI);
      const spec = await this._json(manifestURL, context.signal);
      return await this._configure(spec.character ?? spec, new URL('./', manifestURL), context);
    } catch (error) { return this._loadFailed(error, context); }
  }

  async configure(characterSpec, assetBaseURL = DEFAULT_ASSETS) {
    const context = this._beginLoad();
    try {
      return await this._configure(characterSpec, new URL(assetBaseURL, document.baseURI), context);
    } catch (error) { return this._loadFailed(error, context); }
  }

  async _configure(spec, base, context) {
    const { signal, version } = context;
    if (!spec?.display || ![spec.display.width, spec.display.height].every(value => Number.isFinite(value) && value > 0)) throw new Error('Invalid character display');
    const rootX = spec.rootX ?? .5;
    if (!Number.isFinite(rootX) || rootX < 0 || rootX > 1) throw new Error('Invalid character rootX');
    if (spec.sourceFacing && !['left', 'right'].includes(spec.sourceFacing)) throw new Error('Invalid character sourceFacing');
    if (!base.pathname.endsWith('/')) throw new Error('assetBaseURL must be a directory URL');
    this._spec = structuredClone(spec);
    this._assetBase = base;
    this._configured = true;
    const asset = name => {
      if (typeof name !== 'string' || !name) throw new Error('Missing asset path');
      const url = new URL(name, base);
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || url.search || url.hash) throw new Error('Asset outside assets directory');
      return url;
    };
    const posterURL = asset(spec.poster);
    const loadGait = async id => {
      const gaitSpec = spec[id];
      if (!gaitSpec?.ready) return null;
      try {
        if (gaitSpec.type && gaitSpec.type !== 'atlas') throw new Error('Unsupported gait format');
        const atlasURL = asset(gaitSpec.asset);
        const [grid, timeline, image] = await Promise.all([
          this._json(asset(gaitSpec.manifest), signal), this._json(asset(gaitSpec.timeline), signal), this._image(atlasURL, signal),
        ]);
        const adapter = readGait(grid, timeline, id);
        const stride = gaitSpec.stridePx ?? adapter.stridePx;
        if (stride !== undefined && (!Number.isFinite(stride) || stride <= 0)) throw new Error('Invalid stride');
        if (image.naturalWidth !== adapter.columns * adapter.cellWidth || image.naturalHeight !== adapter.rows * adapter.cellHeight) throw new Error('Atlas size mismatch');
        const poses = gaitSpec.poseFrames;
        const poseFrames = Array.isArray(poses) && poses.length >= 2 &&
          new Set(poses).size === poses.length &&
          poses.every(frame => Number.isInteger(frame) && frame >= adapter.first && frame <= adapter.last) &&
          poses.filter((frame, i) => frame > poses[(i + 1) % poses.length]).length === 1
          ? poses : null;
        return { ...adapter, asset: atlasURL.href, stridePx: stride, poseFrames };
      } catch (error) {
        if (signal.aborted) throw error;
        console.warn(`小林${id === 'jog' ? '小跑' : '走路'}动作暂不可用：${error.message}`);
        return { error: true };
      }
    };
    const [poster, walk, jog] = await Promise.all([this._image(posterURL, signal), loadGait('walk'), loadGait('jog')]);
    if (version !== this._version || signal.aborted) return false;
    this._media = { walk: walk?.error ? null : walk, jog: jog?.error ? null : jog };
    this._errors = { walk: Boolean(walk?.error), jog: Boolean(jog?.error) };
    this._poster.src = poster.src;
    this._character.style.transformOrigin = `${rootX * 100}% 100%`;
    this._facing = spec.sourceFacing || 'right';
    this._ready = true;
    this._loading = false;
    this.renderMotion();
    this._syncClock();
    this.dispatchEvent(new CustomEvent('ready', { detail: this.getState() }));
    return true;
  }

  _loadFailed(error, { version, signal }) {
    if (version !== this._version || signal.aborted) return false;
    this._loading = false;
    this._ready = false;
    this.renderMotion();
    this.dispatchEvent(new CustomEvent('loaderror', { detail: { message: error.message } }));
    return false;
  }

  async _json(url, signal) {
    const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
    if (!response.ok) throw new Error('Asset unavailable');
    return response.json();
  }

  _image(url, signal) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      let timer;
      const cleanup = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); };
      const abort = () => { cleanup(); image.src = ''; reject(new DOMException('Aborted', 'AbortError')); };
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      timer = setTimeout(() => { cleanup(); image.src = ''; reject(new Error('Image loading timed out')); }, 15000);
      image.src = url.href;
      image.decode().then(() => { cleanup(); resolve(image); }, error => { cleanup(); reject(error); });
    });
  }

  _normalizeMotion(motion) {
    const action = motion.action ?? this._motion.action;
    const speed = motion.speed ?? this._motion.speed;
    const direction = motion.direction ?? this._motion.direction;
    if (!['idle', 'walk', 'jog'].includes(action) || !Number.isFinite(speed) || speed < 0 || !['left', 'right'].includes(direction)) throw new TypeError('Invalid motion');
    return { action, speed, direction, forceActive: Boolean(motion.forceActive ?? this._motion.forceActive) };
  }

  setMotion(motion) {
    this._motion = this._normalizeMotion(motion);
    this._facing = this._motion.direction;
    if (this._motion.action === 'idle') this._resetPose();
    this.renderMotion();
    this._syncClock();
    return this.getState();
  }

  advanceMotion(motion, seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new TypeError('dt must be nonnegative seconds');
    this._motion = this._normalizeMotion(motion);
    if (!this._ready || this._paused) return this.getState();
    this._facing = this._motion.direction;
    if (this._reduced || this._motion.action === 'idle') this._resetPose();
    else {
      const requested = this._motion.action;
      const next = this._media[requested] ? requested : this._media.walk ? 'walk' : this._media.jog ? 'jog' : null;
      const selected = this._media[next];
      const previous = this._media[this._activeGait];
      const switching = previous && selected && previous !== selected && this._gait.walking;
      if (switching) {
        this._gait = {
          ...this._gait,
          phase: matchGaitPhase(this._gait.phase, previous, selected),
          rate: this._gait.rate * previous.fps / selected.fps,
        };
      } else if (this._activeGait !== next) {
        this._gait = { ...emptyGait(), speed: this._gait.speed };
      }
      this._activeGait = next;
      const stride = selected ? (this._spec[next].stridePx || selected.stridePx || this._spec.display.width * .72) * this._width / this._spec.display.width : 180;
      this._gait = advanceGait(this._gait, this._motion.speed, switching ? 0 : seconds, selected, stride, this._motion.forceActive);
    }
    this.renderMotion();
    return this.getState();
  }

  pause() { this._paused = true; this._stopClock(); this.renderMotion(); return this.getState(); }
  resume() { this._paused = false; this.renderMotion(); this._syncClock(); return this.getState(); }
  stand() { return this.setMotion({ action: 'idle' }); }

  _resetPose() { this._activeGait = null; this._gait = emptyGait(); }
  _measure() {
    const rect = this.getBoundingClientRect();
    this._width = rect.width || this._spec?.display.width || 240;
    this._height = rect.height || this._spec?.display.height || 320;
    this.renderMotion();
  }
  _canRun() {
    return this.isConnected && !this.hasAttribute('controlled') && this._ready && !this._paused && !this._reduced && this._visible && this._focused && !document.hidden && this._motion.action !== 'idle';
  }
  _schedule() { if (!this._raf && this._canRun()) this._raf = requestAnimationFrame(this._tick); }
  _stopClock() { if (this._raf) cancelAnimationFrame(this._raf); this._raf = 0; this._lastTime = 0; }
  _syncClock() { this._stopClock(); this._schedule(); }

  renderMotion() {
    const selected = this._media[this._activeGait];
    this._animated = Boolean(this._ready && !this._reduced && selected && this._gait.walking);
    this._frame = this._animated ? selected.first + Math.floor(this._gait.phase) % (selected.last - selected.first + 1) : 0;
    this._sprite.hidden = !this._animated;
    this._poster.hidden = this._animated || !this._ready;
    this._character.style.transform = `scaleX(${this._facing === (this._spec?.sourceFacing || 'right') ? 1 : -1})`;
    if (this._animated) {
      this._sprite.style.backgroundImage = `url("${selected.asset}")`;
      // Percentages keep one atlas cell aligned to the element before ancestor transforms.
      this._sprite.style.backgroundSize = `${selected.columns * 100}% ${selected.rows * 100}%`;
      this._sprite.style.backgroundPosition = `${selected.columns > 1 ? (this._frame % selected.columns) / (selected.columns - 1) * 100 : 0}% ${selected.rows > 1 ? Math.floor(this._frame / selected.columns) / (selected.rows - 1) * 100 : 0}%`;
    }
    this.dataset.state = !this._ready ? this._loading ? 'loading' : 'error' : this._reduced ? 'reduced' : this._paused ? 'frozen' : this._animated ? this._activeGait === 'jog' ? 'jogging' : 'walking' : 'idle';
    this.dataset.frame = String(this._frame);
    this.dataset.facing = this._facing;
    this.dataset.gait = this._activeGait || 'idle';
    this.dataset.walkReady = String(Boolean(this._media.walk));
    this.dataset.jogReady = String(Boolean(this._media.jog));
    return this.getState();
  }

  getState() {
    return {
      ready: this._ready, walkReady: Boolean(this._media.walk), jogReady: Boolean(this._media.jog),
      walkError: this._errors.walk, jogError: this._errors.jog,
      action: this._motion.action, activeGait: this._activeGait,
      gait: { ...this._gait }, frame: this._frame, facing: this._facing,
      animated: this._animated, reducedMotion: this._reduced, paused: this._paused,
    };
  }
}

if (globalThis.customElements && !customElements.get('xiaolin-walker')) customElements.define('xiaolin-walker', XiaolinWalker);
