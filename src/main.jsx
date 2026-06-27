import React, { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Hand, Pause, Play, RotateCcw, ScanLine, Upload, Zap } from 'lucide-react';
import ParticleStage from './ParticleStage.jsx';
import './styles.css';

const artworks = [
  {
    id: 'mountains',
    title: '千里江山图',
    author: 'WANG XIMENG',
    brief: '北宋青绿山水长卷，群峰、江渚与金线层层展开',
    palette: ['#f4cd62', '#d6a637', '#5da475', '#1e655e', '#fbf3c7'],
    form: 'landscape',
    imageSrc: '/artworks/原图参考/千里江山图.png',
  },
  {
    id: 'starry',
    title: '星月夜',
    author: 'VINCENT VAN GOGH',
    brief: '旋涡星云、月亮、村庄与柏树构成的夜色粒子场',
    palette: ['#f4d35e', '#1e8ec1', '#0a2d5c', '#f8f0b0', '#65c4db'],
    form: 'starry',
    imageSrc: '/artworks/原图参考/星月夜.png',
  },
  {
    id: 'sunrise',
    title: '日出印象',
    author: 'CLAUDE MONET',
    brief: '雾蓝港口、橙红日轮与水面倒影的印象派粒子层',
    palette: ['#f36b2f', '#f1b35d', '#1d7b8a', '#244d66', '#d9c997'],
    form: 'sunrise',
    imageSrc: '/artworks/原图参考/日出印象.png',
  },
  {
    id: 'custom',
    title: '自定义作品',
    author: 'CUSTOM ARTWORK',
    brief: '上传图像后读取色彩并生成粒子图谱',
    palette: ['#f0c36a', '#67b39b', '#cddac5', '#4d756e', '#fff4cd'],
    form: 'custom',
  },
];

const moodPresets = {
  happy: { label: 'MATCHED: HAPPY / 喜悦', energy: 1.35, spread: 1.08, pulse: 1.45, brightness: 1.36, tint: '#ffd45a', line: '#ffe7a0' },
  calm: { label: 'MATCHED: CALM / 平静', energy: 0.62, spread: 0.82, pulse: 0.7, brightness: 0.95, tint: '#65d7c8', line: '#a8fff2' },
  lonely: { label: 'MATCHED: LONELY / 孤独', energy: 0.44, spread: 1.42, pulse: 0.55, brightness: 0.58, tint: '#7b8cff', line: '#9da8ff' },
  intense: { label: 'MATCHED: INTENSE / 激烈', energy: 1.95, spread: 1.62, pulse: 2.1, brightness: 1.55, tint: '#ff7248', line: '#ffb061' },
};

const visualPresets = [
  { id: 'default', label: '默认展示', settings: { range: 100, density: 24000, depth: 420, speed: 48 } },
  { id: 'hd', label: '高清展示', settings: { range: 70, density: 30000, depth: 440, speed: 38 } },
  { id: 'motion', label: '动态演示', settings: { range: 110, density: 26000, depth: 460, speed: 88 } },
];

function matchMood(input) {
  const value = input.trim().toLowerCase();
  if (!value) return { label: 'AWAITING INPUT...', energy: 1, spread: 1, pulse: 1, brightness: 1, tint: '#f1c66b', line: '#f1c66b' };
  if (/开心|快乐|喜悦|happy|joy|bright/.test(value)) return moodPresets.happy;
  if (/平静|安静|宁静|calm|peace|soft/.test(value)) return moodPresets.calm;
  if (/孤独|寂寞|冷|lonely|alone|empty/.test(value)) return moodPresets.lonely;
  if (/激烈|愤怒|燃烧|风暴|intense|storm|rage|fire/.test(value)) return moodPresets.intense;
  return { label: 'MATCHED: POETIC / 诗意', energy: 1.08, spread: 1.18, pulse: 1.08, brightness: 1.12, tint: '#d8b6ff', line: '#ead6ff' };
}

function App() {
  const fileInputRef = useRef(null);
  const [artworkId, setArtworkId] = useState('mountains');
  const [mode, setMode] = useState('compose');
  const [rhythm, setRhythm] = useState(false);
  const [gesture, setGesture] = useState(false);
  const [paused, setPaused] = useState(false);
  const [moodText, setMoodText] = useState('');
  const [mood, setMood] = useState(matchMood(''));
  const [moodTrigger, setMoodTrigger] = useState(0);
  const [settings, setSettings] = useState({ range: 100, density: 24000, depth: 420, speed: 48 });
  const [visualPreset, setVisualPreset] = useState('default');
  const [customImage, setCustomImage] = useState(null);

  const activeArtwork = useMemo(
    () => artworks.find((item) => item.id === artworkId) || artworks[0],
    [artworkId],
  );

  const updateSetting = (key, value) => {
    setVisualPreset('custom');
    setSettings((current) => ({ ...current, [key]: Number(value) }));
  };

  const applyVisualPreset = (preset) => {
    setVisualPreset(preset.id);
    setSettings(preset.settings);
  };

  const generateMood = () => {
    const nextMood = matchMood(moodText);
    setMood({ ...nextMood, trigger: Date.now() });
    setMoodTrigger((value) => value + 1);
  };

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomImage(url);
    setArtworkId('custom');
    setMood({ label: 'ARTWORK ANALYZED', energy: 1.15, spread: 1.06, pulse: 1.08, brightness: 1.18 });
  };

  const reset = () => {
    setMode('compose');
    setRhythm(false);
    setGesture(false);
    setPaused(false);
    setMoodText('');
    setMood(matchMood(''));
    setVisualPreset('default');
    setSettings({ range: 100, density: 24000, depth: 420, speed: 48 });
  };

  return (
    <main className="experience">
      <ParticleStage
        artwork={activeArtwork}
        customImage={customImage}
        settings={settings}
        mode={mode}
        rhythm={rhythm}
        gesture={gesture}
        paused={paused}
        mood={{ ...mood, trigger: moodTrigger }}
      />

      <section className="panel panel-left">
        <div className="title-block">
          <span className="vertical-line" />
          <div>
            <h1>{activeArtwork.title}</h1>
            <p>{activeArtwork.author} / 数字粒子档案</p>
            <p>{activeArtwork.brief}</p>
          </div>
        </div>

        <div className="epoch">
          <strong>{activeArtwork.id === 'mountains' ? '千载' : 'ECHO'}</strong>
          <span>{activeArtwork.id.toUpperCase()}</span>
        </div>

        <div className="scan-log">
          <p>&gt;&gt; Scanning Vectors</p>
          <p>&gt;&gt; Linking Pixels</p>
          <p>&gt;&gt; Mapping Particle Depth</p>
          <p>&gt;&gt; Calculating Resonance</p>
        </div>

        <div className="media-grid" aria-label="Associated media">
          <button>VIDEO_01</button>
          <button>DOC_HIST</button>
          <button>JPG REF_MAP</button>
          <button>TXT METADATA</button>
        </div>

        <div className="action-row">
          <button className="primary" onClick={() => setMode('scan')}>
            深度扫描 <span>DEEP SCAN</span>
          </button>
          <button onClick={() => setMode('compose')}>
            重组 <span>RECOMPOSE</span>
          </button>
        </div>

        <div className="artwork-tabs">
          {artworks.map((item) => (
            <button
              key={item.id}
              className={item.id === artworkId ? 'active' : ''}
              onClick={() => setArtworkId(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>

        <input ref={fileInputRef} className="hidden-input" type="file" accept="image/*" onChange={handleUpload} />
        <button className="upload-button" onClick={() => fileInputRef.current?.click()}>
          <Upload size={16} />
          上传作品 / UPLOAD ARTWORK
        </button>
      </section>

      <section className="panel panel-right">
        <h2>MOOD RESONANCE / 情绪共鸣</h2>
        <input
          value={moodText}
          onChange={(event) => setMoodText(event.target.value)}
          placeholder="输入此刻情绪 / 想法..."
        />
        <button className="generate" onClick={generateMood}>
          生成 · GENERATE
        </button>
        <p className="mood-label">{mood.label}</p>
        <p className="mood-hint">试试：开心 / 平静 / 孤独 / 激烈 / 山河辽阔</p>
      </section>

      <div className="mode-stack">
        <button className={rhythm ? 'active' : ''} onClick={() => setRhythm((value) => !value)}>
          <Zap size={19} />
          <span>RHYTHM</span>
        </button>
        <button className={gesture ? 'active' : ''} onClick={() => setGesture((value) => !value)}>
          <Hand size={19} />
          <span>GESTURE</span>
        </button>
      </div>

      <section className="control-dock">
        <div className="transport">
          <button onClick={() => setPaused((value) => !value)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
          <button onClick={reset}><RotateCcw size={18} /></button>
          <span className="bars" />
        </div>
        <div className="preset-row">
          {visualPresets.map((preset) => (
            <button
              key={preset.id}
              className={visualPreset === preset.id ? 'active' : ''}
              onClick={() => applyVisualPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="sliders">
          {[
            ['range', 'RANGE', 60, 240],
            ['density', 'DENSITY', 10000, 30000],
            ['depth', 'DEPTH', 40, 620],
            ['speed', 'SPEED', 10, 140],
          ].map(([key, label, min, max]) => (
            <label key={key}>
              <span>{label}</span>
              <input
                type="range"
                min={min}
                max={max}
                value={settings[key]}
                onChange={(event) => updateSetting(key, event.target.value)}
              />
              <output>{settings[key]}</output>
            </label>
          ))}
        </div>
      </section>

      <button className="reset-view" onClick={reset}>
        <ScanLine size={17} />
        RESET VIEW
      </button>

      <div className="status-readout">
        <Activity size={15} />
        <span>{gesture ? 'GESTURE ACTIVE' : rhythm ? 'RHYTHM LINKED' : mode === 'scan' ? 'DEPTH SCAN' : 'ONLINE'}</span>
      </div>

      <div className="grain" />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
