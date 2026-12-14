const gate = document.querySelector('[data-model-gate]');
const live = document.querySelector('[data-model-live]');
const button = document.querySelector('[data-load-model]');
const label = button.querySelector('[data-load-label]');
const status = document.querySelector('[data-model-state]');
const recovery = document.querySelector('.model-recovery-link');
const viewerTemplate = live.firstElementChild.cloneNode(true);
const isEn = () => document.documentElement.dataset.lang === 'en';
const reasons = {
  module: {
    zh: '本地查看器模块未能加载。请检查预览服务后重试，也可继续查看静帧或返回实验硬件。',
    en: 'Failed to load the local 3D viewer module. Check the preview server and retry, or continue viewing the still poster or return to Hardware.'
  },
  asset: {
    zh: '肩部装配文件或 Draco 解码资源未能读取。请检查预览服务后重试，也可继续查看静帧。',
    en: 'Failed to load the shoulder assembly model or Draco decoder. Check the preview server and retry, or continue viewing the still poster.'
  },
  webgl: {
    zh: '浏览器无法启动 WebGL。请启用硬件加速或换用支持 WebGL 的浏览器，也可继续查看静帧。',
    en: 'WebGL could not be initialized. Enable hardware acceleration or use a WebGL-capable browser, or continue viewing the still poster.'
  },
  'webgl-lost': {
    zh: 'WebGL 连接已中断。可以重试三维模型，也可继续查看静帧。',
    en: 'WebGL context was lost. You can retry the 3D model or continue viewing the still poster.'
  }
};
const txt = {
  fallback: {
    zh: '三维场景初始化失败。可以重试，也可继续查看静帧或返回实验硬件。',
    en: '3D scene initialization failed. You can retry, view the still poster, or return to Hardware.'
  },
  retry: { zh: '重试三维模型', en: 'Retry 3D Model' },
  fileWarn: {
    zh: '请使用本地 HTTP 预览打开三维模型。',
    en: 'Open this page through the local HTTP preview server to load the 3D model.'
  },
  preparing: { zh: '正在准备三维交互…', en: 'Preparing interactive 3D viewer…' }
};
function pick(pair) { return pair[isEn() ? 'en' : 'zh']; }

let modulePromise;
let importAttempt = 0;
function getViewer() {
  if (!modulePromise) {
    const url = new URL('./viewer.mjs', import.meta.url);
    if (++importAttempt > 1) url.searchParams.set('retry', importAttempt);
    modulePromise = import(url.href).catch(cause => {
      modulePromise = undefined;
      throw Object.assign(new Error('Viewer module failed', {cause}), {code:'module'});
    });
  }
  return modulePromise;
}
function showFailure(error) {
  live.hidden = true;
  live.replaceChildren();
  gate.hidden = false;
  status.dataset.error = error.code || 'initialization';
  status.textContent = reasons[error.code] ? pick(reasons[error.code]) : pick(txt.fallback);
  label.textContent = pick(txt.retry);
  recovery.hidden = false;
  button.disabled = false;
  button.focus();
}

button.hidden = location.protocol === 'file:';
if (button.hidden) status.textContent = pick(txt.fileWarn);
window.addEventListener('exo:langchange', () => {
  if (button.hidden) status.textContent = pick(txt.fileWarn);
  else if (status.dataset.error) {
    const code = status.dataset.error;
    status.textContent = reasons[code] ? pick(reasons[code]) : pick(txt.fallback);
    label.textContent = pick(txt.retry);
  }
  if (!live.hidden) window.__exoSyncLang?.(live);
});
button.addEventListener('click', async () => {
  button.disabled = true;
  delete status.dataset.error;
  recovery.hidden = true;
  status.textContent = pick(txt.preparing);
  live.replaceChildren(viewerTemplate.cloneNode(true));
  window.__exoSyncLang?.(live);
  live.hidden = false;
  gate.hidden = true;
  try {
    const {mountViewer} = await getViewer();
    await mountViewer(live.firstElementChild, {onFailure:showFailure});
    if (!live.hidden) live.querySelector('.exo-canvas').focus({preventScroll:true});
  } catch (error) {
    showFailure(error);
  }
});
