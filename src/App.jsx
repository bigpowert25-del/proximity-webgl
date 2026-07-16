import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import FieldCanvas from './FieldCanvas.jsx';

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_SETTINGS = {
  mode: 3,
  radius: 2.65,
  force: 1.9,
  falloff: 1.55,
  wave: 0.72,
  speed: 1,
};

const MODES = [
  { id: 0, name: '排斥', description: '从接近点向外推开' },
  { id: 1, name: '聚合', description: '向接近点吸附聚拢' },
  { id: 2, name: '涡旋', description: '围绕接近点旋转抬升' },
  { id: 3, name: '生命体', description: '呼吸、扩散并对接近点产生排斥' },
];

const CONTROL_FIELDS = [
  { key: 'radius', label: '作用半径', min: 1.2, max: 4.6, step: 0.05 },
  { key: 'force', label: '形变强度', min: 0.25, max: 3.8, step: 0.05 },
  { key: 'falloff', label: '边缘衰减', min: 0.55, max: 3.6, step: 0.05 },
  { key: 'wave', label: '场域波动', min: 0, max: 1.8, step: 0.05 },
];

function Icon({ name }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

  if (name === 'pause') {
    return <svg {...common}><path d="M8 5v14M16 5v14" /></svg>;
  }
  if (name === 'play') {
    return <svg {...common}><path d="m9 6 9 6-9 6Z" /></svg>;
  }
  if (name === 'reset') {
    return <svg {...common}><path d="M4 4v6h6M20 20v-6h-6" /><path d="M5.4 15a8 8 0 0 0 13.1 2.6L20 16M4 8l1.5-1.6A8 8 0 0 1 18.6 9" /></svg>;
  }
  return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 8v8M8 12h8" /></svg>;
}

function RangeControl({ field, value, onChange }) {
  const progress = ((value - field.min) / (field.max - field.min)) * 100;
  return (
    <label className="range-control">
      <span className="range-meta">
        <span>{field.label}</span>
        <output>{value.toFixed(2)}</output>
      </span>
      <input
        type="range"
        aria-label={field.label}
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        style={{ '--range-progress': `${progress}%` }}
        onChange={(event) => onChange(field.key, Number(event.target.value))}
      />
    </label>
  );
}

function Controls({ settings, quality, paused, onSettingChange, onModeChange, onQualityChange, onPause, onReset }) {
  return (
    <aside className="control-dock" aria-label="近场参数控制台">
      <div className="dock-heading">
        <div>
          <p>现场控制</p>
          <span>每次改动直接写入 GPU uniform</span>
        </div>
        <span className="live-indicator"><i />LIVE</span>
      </div>

      <div className="mode-switcher" aria-label="形变模式">
        {MODES.map((mode) => (
          <button
            type="button"
            key={mode.id}
            className={settings.mode === mode.id ? 'active' : ''}
            aria-pressed={settings.mode === mode.id}
            title={mode.description}
            onClick={() => onModeChange(mode.id)}
          >
            {mode.name}
          </button>
        ))}
      </div>

      <div className="range-grid">
        {CONTROL_FIELDS.map((field) => (
          <RangeControl key={field.key} field={field} value={settings[field.key]} onChange={onSettingChange} />
        ))}
      </div>

      <div className="dock-footer">
        <div className="quality-switcher" aria-label="渲染质量">
          {[
            ['eco', '节能'],
            ['balanced', '均衡'],
            ['ultra', '精细'],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={quality === id ? 'active' : ''}
              aria-pressed={quality === id}
              onClick={() => onQualityChange(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="icon-actions">
          <button type="button" aria-label={paused ? '继续动画' : '暂停动画'} title={paused ? '继续动画' : '暂停动画'} onClick={onPause}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
          <button type="button" aria-label="重置参数" title="重置参数" onClick={onReset}>
            <Icon name="reset" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function App() {
  const appRef = useRef(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [quality, setQuality] = useState(() => (
    window.matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 'eco' : 'balanced'
  ));
  const [paused, setPaused] = useState(false);
  const [performance, setPerformance] = useState({ fps: 0, instances: 0, drawCalls: 0 });
  const [webGLError, setWebGLError] = useState(false);

  const words = useMemo(() => (
    '鼠标不是光标，而是一股力。每一个实例都在同一条 GPU 指令里判断距离、方向与衰减，然后共同形成看得见的场。'
      .split('')
  ), []);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.site-nav', { y: -24, opacity: 0, duration: 0.8 })
        .from('.hero-kicker, .hero-title .line, .hero-copy, .hero-instruction', {
          y: 42,
          opacity: 0,
          duration: 0.92,
          stagger: 0.08,
        }, '-=0.35')
        .from('.control-dock, .performance-card', { y: 34, opacity: 0, duration: 0.82, stagger: 0.1 }, '-=0.52');

      gsap.to('.manifesto-copy span', {
        opacity: 1,
        color: '#f2f3ec',
        stagger: 0.018,
        ease: 'none',
        scrollTrigger: {
          trigger: '.manifesto-copy',
          start: 'top 78%',
          end: 'bottom 42%',
          scrub: 0.6,
        },
      });

      gsap.from('.system-card', {
        y: 72,
        opacity: 0,
        scale: 0.94,
        stagger: 0.12,
        scrollTrigger: {
          trigger: '.system-grid',
          start: 'top 78%',
          end: 'bottom 72%',
          scrub: 0.55,
        },
      });
    }, appRef);

    return () => context.revert();
  }, []);

  const handleSettingChange = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const handleReset = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setPaused(false);
  }, []);

  const handlePerformance = useCallback((nextPerformance) => {
    setPerformance(nextPerformance);
  }, []);

  const handleWebGLError = useCallback(() => {
    setWebGLError(true);
  }, []);

  return (
    <main className="app-shell" ref={appRef}>
      <nav className="site-nav" aria-label="主导航">
        <a className="wordmark" href="#top" aria-label="PROXIMITY 首页">
          <span className="wordmark-mark" />
          PROXIMITY
        </a>
        <div className="nav-meta">
          <span>SPICY LIFEFORM / GPU FIELD</span>
          <a href="#method">工作原理</a>
        </div>
      </nav>

      <section className="hero" id="top">
        <div className="canvas-stage" aria-hidden={webGLError}>
          {webGLError ? (
            <div className="webgl-fallback">
              <div className="fallback-orbit" />
              <p>当前浏览器未启用 WebGL，已切换为静态场域。</p>
            </div>
          ) : (
            <FieldCanvas
              settings={settings}
              paused={paused}
              quality={quality}
              onPerformance={handlePerformance}
              onWebGLError={handleWebGLError}
            />
          )}
        </div>

        <div className="hero-content">
          <p className="hero-kicker">Spicy 粒子生命体实验</p>
          <h1 className="hero-title">
            <span className="line">它在呼吸，</span>
            <span className="line">也会躲开你。</span>
          </h1>
          <p className="hero-copy">
            最多 4,100 个程序化实例只用一次绘制。生命体模式叠加呼吸、水波和接近排斥；也可以切回排斥、聚合或涡旋，比较同一套 GPU 场的不同性格。
          </p>
          <p className="hero-instruction"><span />移动鼠标或拖动触控点进入场域</p>
        </div>

        <div className="hero-instruments">
          <Controls
            settings={settings}
            quality={quality}
            paused={paused}
            onSettingChange={handleSettingChange}
            onModeChange={(mode) => handleSettingChange('mode', mode)}
            onQualityChange={setQuality}
            onPause={() => setPaused((current) => !current)}
            onReset={handleReset}
          />

          <aside className="performance-card" aria-label="实时渲染指标">
            <div><span>FPS</span><strong>{performance.fps || '—'}</strong></div>
            <div><span>实例</span><strong>{performance.instances.toLocaleString()}</strong></div>
            <div><span>绘制</span><strong>{performance.drawCalls || '—'}</strong></div>
            <p>{quality === 'eco' ? '移动端节能路径' : 'GPU 实例化路径'}</p>
          </aside>
        </div>
      </section>

      <section className="method" id="method">
        <div className="method-heading">
          <p>接近函数，进入浏览器。</p>
          <span>Geometry Nodes 的思维方式，被翻译成实时着色器。</span>
        </div>
        <p className="manifesto-copy" aria-label={words.join('')}>
          {words.map((word, index) => <span key={`${word}-${index}`} aria-hidden="true">{word}</span>)}
        </p>

        <div className="system-grid">
          <article className="system-card card-wide">
            <div className="formula-visual" aria-hidden="true">
              <div className="formula-ring ring-one" />
              <div className="formula-ring ring-two" />
              <div className="formula-pointer" />
            </div>
            <div>
              <p>距离场</p>
              <h2>distance → falloff → displacement</h2>
              <span>每个实例在顶点着色器中独立计算，不需要逐个回传 CPU。</span>
            </div>
          </article>

          <article className="system-card card-stat">
            <p>一次绘制</p>
            <strong>01</strong>
            <span>共享几何体，共享材质，只传递每个实例的基准位置。</span>
          </article>

          <article className="system-card card-mobile">
            <div className="mobile-lines" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            <div>
              <p>移动降级</p>
              <strong>960 实例</strong>
              <span>触控设备自动降低密度、像素比与抗锯齿成本，交互逻辑保持不变。</span>
            </div>
          </article>
        </div>
      </section>

      <footer className="site-footer">
        <div>
          <p>它不会记住你的路径。</p>
          <h2>让 Spicy 再呼吸一次。</h2>
        </div>
        <button type="button" onClick={handleReset}>
          重置场域
          <Icon name="reset" />
        </button>
        <p className="footer-note">THREE.JS · INSTANCED BUFFER GEOMETRY · GLSL</p>
      </footer>
    </main>
  );
}

export default App;
