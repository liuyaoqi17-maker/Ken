// 全局状态
const state = {
  canvas: { width: 1920, height: 700, scale: 1 },
  bgType: 'bg-image',
  bgSolid: '#f8f9fa',
  bgGrad: { c1: '#ff758c', c2: '#ff7eb3', angle: 135 },
  bgImageParams: { url: 'default-bg.jpg', scale: 100 },
  images: [],
  texts: {
    // 整体居中计算：画板高度700，总元素预估高度 187(title) + 20(gap) + 42(sub) + 20(gap) + 62(price) + 20(gap) + 60(btn) = 411
    // (700 - 411) / 2 ≈ 145
    title: { text: "<p>618全民狂欢节</p><p>强势震撼来袭</p>", size: 72, color: "#111111", x: 100, y: 145, fontWeight: 900 },
    subtitle: { text: "<p>即买即送，先到先得</p>", size: 32, color: "#666666", x: 100, y: 352, fontWeight: 500 },
    price: { text: "全场¥199起", size: 48, color: "#e53e3e", x: 100, y: 414, fontWeight: 800 },
    button: { text: "立即抢购", size: 28, color: "white", btnColor: "#D32F2F", x: 100, y: 496, fontWeight: 700 }
  },
  booth: { url: 'booth/style5.png', width: 500, x: 0, y: 0 },
  showGuides: false
};

// 工具：防抖
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => { clearTimeout(timeout); func(...args); };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// 交互与渲染核心逻辑
document.addEventListener('DOMContentLoaded', () => {
  // DOM 元素引用
  const dom = {
    sidebar: document.querySelector('.sidebar'),
    sidebarResizer: document.getElementById('sidebar-resizer'),
    canvas: document.getElementById('banner-canvas'),
    canvasBg: document.getElementById('canvas-bg'),
    viewport: document.getElementById('viewport'),
    viewportBox: document.getElementById('viewport-box'),
    boothLayer: document.getElementById('booth-layer'),
    boothSelect: document.getElementById('booth-select'),
    boothScale: document.getElementById('booth-scale'),
    widthInp: document.getElementById('canvas-width'),
    heightInp: document.getElementById('canvas-height'),
    presetSel: document.getElementById('preset-size'),
    zoomLevel: document.getElementById('zoom-level'),
    textsLayers: {
      title: document.getElementById('layer-title'),
      subtitle: document.getElementById('layer-subtitle'),
      price: document.getElementById('layer-price'),
      button: document.getElementById('layer-button')
    }
  };

  // 侧边栏拖拽缩放逻辑
  let isResizingSidebar = false;
  dom.sidebarResizer.addEventListener('mousedown', (e) => {
    isResizingSidebar = true;
    dom.sidebarResizer.classList.add('active');
    document.body.style.cursor = 'col-resize';
    // 阻止拖拽导致文字选中
    e.preventDefault();
  });
  window.addEventListener('mousemove', (e) => {
    if (!isResizingSidebar) return;
    const minWidth = 320;
    const maxWidth = 650;
    let newWidth = e.clientX;
    if (newWidth < minWidth) newWidth = minWidth;
    if (newWidth > maxWidth) newWidth = maxWidth;
    dom.sidebar.style.width = newWidth + 'px';
    // 当侧边栏宽度改变时也要更新自适应缩放比例（防抖优化）
    renderCanvasSize();
  });
  window.addEventListener('mouseup', () => {
    if (isResizingSidebar) {
      isResizingSidebar = false;
      dom.sidebarResizer.classList.remove('active');
      document.body.style.cursor = '';
    }
  });

  // 初始化辅助线
  const guidesContainer = document.createElement('div');
  guidesContainer.className = 'guides-container';
  guidesContainer.innerHTML = '<div class="guide-h"></div><div class="guide-v"></div>';
  dom.canvas.appendChild(guidesContainer);

  const renderCanvasSize = () => {
    dom.canvas.style.width = `${state.canvas.width}px`;
    dom.canvas.style.height = `${state.canvas.height}px`;
    
    // 自适应缩放
    const wrapper = document.getElementById('canvas-wrapper');
    const vw = wrapper.clientWidth - 80;
    const vh = wrapper.clientHeight - 80;
    const scaleX = vw / state.canvas.width;
    const scaleY = vh / state.canvas.height;
    state.canvas.scale = Math.min(scaleX, scaleY, 1);
    
    updateViewportTransform();
  };

  const updateViewportTransform = () => {
    dom.viewport.style.transform = `scale(${state.canvas.scale})`;
    dom.zoomLevel.innerText = `${Math.round(state.canvas.scale * 100)}%`;
    
    // 同步给包裹器设置动态宽高，切断内部全尺寸元素导致的错误水平延伸限制
    if (dom.viewportBox) {
      dom.viewportBox.style.width = `${state.canvas.width * state.canvas.scale}px`;
      dom.viewportBox.style.height = `${state.canvas.height * state.canvas.scale}px`;
    }
  };

  // 尺寸输入调整
  [dom.widthInp, dom.heightInp].forEach(el => {
    el.addEventListener('change', (e) => {
      const val = parseInt(e.target.value) || 800;
      if (e.target.id === 'canvas-width') state.canvas.width = val;
      else state.canvas.height = val;
      renderCanvasSize();
    });
  });

  dom.presetSel.addEventListener('change', (e) => {
    const [w, h] = e.target.value.split(',');
    state.canvas.width = parseInt(w);
    state.canvas.height = parseInt(h);
    dom.widthInp.value = w;
    dom.heightInp.value = h;
    renderCanvasSize();
  });

  // 背景渲染
  const renderBackground = () => {
    if (state.bgType === 'bg-solid') {
      dom.canvasBg.style.background = state.bgSolid;
    } else if (state.bgType === 'bg-gradient') {
      dom.canvasBg.style.background = `linear-gradient(${state.bgGrad.angle}deg, ${state.bgGrad.c1}, ${state.bgGrad.c2})`;
    } else if (state.bgType === 'bg-image') {
      if(state.bgImageParams.url) {
        dom.canvasBg.style.background = `url(${state.bgImageParams.url}) no-repeat center center`;
        dom.canvasBg.style.backgroundSize = `${state.bgImageParams.scale}% ${state.bgImageParams.scale}%`;
      } else {
        dom.canvasBg.style.background = state.bgSolid;
      }
    }
  };

  // 背景选择器事件
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn, .tab-content').forEach(el => el.classList.remove('active'));
      const targetBg = e.target.getAttribute('data-target');
      e.target.classList.add('active');
      document.getElementById(targetBg).classList.add('active');
      state.bgType = targetBg;
      renderBackground();
    });
  });

  document.getElementById('bg-solid-color').addEventListener('input', (e) => {
    state.bgSolid = e.target.value;
    document.getElementById('bg-solid-hex').innerText = e.target.value;
    renderBackground();
  });

  ['bg-grad-color1', 'bg-grad-color2', 'bg-grad-angle'].forEach(id => {
    document.getElementById(id).addEventListener('input', (e) => {
      if(id === 'bg-grad-color1') state.bgGrad.c1 = e.target.value;
      if(id === 'bg-grad-color2') state.bgGrad.c2 = e.target.value;
      if(id === 'bg-grad-angle') state.bgGrad.angle = e.target.value;
      renderBackground();
    });
  });

  // 背景图片上传及缩放
  document.getElementById('bg-image-upload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if(file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        state.bgImageParams.url = ev.target.result;
        renderBackground();
      };
      reader.readAsDataURL(file);
    }
  });

  document.getElementById('bg-image-scale').addEventListener('input', (e) => {
    state.bgImageParams.scale = e.target.value;
    renderBackground();
  });

  // 文案渲染
  const renderTexts = () => {
    Object.keys(state.texts).forEach(key => {
      const cfg = state.texts[key];
      const layer = dom.textsLayers[key];
      if(!cfg.text) { layer.style.display = 'none'; return; }
      
      layer.style.display = 'block';
      layer.style.left = `${cfg.x}px`;
      layer.style.top = `${cfg.y}px`;
      layer.style.fontSize = `${cfg.size}px`;
      layer.style.fontWeight = cfg.fontWeight;
      
      if (key === 'button') {
        const btnBox = layer.querySelector('.btn-box');
        btnBox.innerText = cfg.text;
        btnBox.style.color = cfg.color;
        btnBox.style.backgroundColor = cfg.btnColor;
      } else {
        const content = layer.querySelector('.content');
        if (key === 'title' || key === 'subtitle') {
          content.innerHTML = cfg.text;
        } else {
          content.innerText = cfg.text;
        }
        content.style.color = cfg.color;
      }
    });
  };

  // 文案输入事件
  ['title', 'subtitle', 'price', 'button'].forEach(key => {
    const textEl = document.getElementById(`text-${key}`);
    const sizeEl = document.getElementById(`${key}-size`);
    const colorEl = document.getElementById(`${key}-color`);
    
    if(textEl) textEl.addEventListener('input', (e) => { state.texts[key].text = e.target.value; renderTexts(); });
    if(sizeEl) sizeEl.addEventListener('input', (e) => { state.texts[key].size = parseInt(e.target.value); renderTexts(); });
    if(colorEl) colorEl.addEventListener('input', (e) => { 
        if(key === 'button') state.texts[key].btnColor = e.target.value;
        else state.texts[key].color = e.target.value; 
        renderTexts(); 
    });
  });

  // 简易拖拽逻辑实现 (文本与图片)
  let activeDragEl = null;
  let dragOffset = { x: 0, y: 0 };

  const startDrag = (e, el, logicObj) => {
    activeDragEl = { el, logicObj };
    const rect = el.getBoundingClientRect();
    const scale = state.canvas.scale;
    // 计算点击位置在元素内部的偏移量（由于画布被缩放，需 / scale）
    dragOffset.x = (e.clientX - rect.left) / scale;
    dragOffset.y = (e.clientY - rect.top) / scale;
    
    Object.values(dom.textsLayers).forEach(layer => layer.classList.remove('active'));
    el.classList.add('active');
  };

  Object.keys(dom.textsLayers).forEach(key => {
    const layer = dom.textsLayers[key];
    layer.addEventListener('mousedown', (e) => {
      startDrag(e, layer, state.texts[key]);
    });
  });

  window.addEventListener('mousemove', (e) => {
    if (!activeDragEl) return;
    const canvasRect = dom.canvas.getBoundingClientRect();
    const scale = state.canvas.scale;
    
    // 计算移动后的位置
    let newX = (e.clientX - canvasRect.left) / scale - dragOffset.x;
    let newY = (e.clientY - canvasRect.top) / scale - dragOffset.y;
    
    activeDragEl.logicObj.x = newX;
    activeDragEl.logicObj.y = newY;
    
    if (activeDragEl.el.classList.contains('text-layer')) {
      renderTexts();
    } else if (activeDragEl.el.classList.contains('draggable-img')) {
      activeDragEl.el.style.left = `${newX}px`;
      activeDragEl.el.style.top = `${newY}px`;
    }
  });

  window.addEventListener('mouseup', () => {
    if(activeDragEl) {
      activeDragEl.el.classList.remove('active');
      activeDragEl = null;
    }
  });

  // 展台渲染逻辑与控制
  const renderBooth = () => {
    dom.boothLayer.innerHTML = '';
    if (!state.booth.url) return;
    const boothEl = document.createElement('div');
    boothEl.className = 'draggable-img booth-element';
    boothEl.style.width = `${state.booth.width}px`;
    boothEl.style.left = `${state.booth.x}px`;
    boothEl.style.top = `${state.booth.y}px`;
    boothEl.innerHTML = `<img src="${state.booth.url}" draggable="false">`;
    boothEl.addEventListener('mousedown', (e) => startDrag(e, boothEl, state.booth));
    dom.boothLayer.appendChild(boothEl);
  };

  const setBooth = (url) => {
    if (!url) {
      state.booth.url = '';
      renderBooth();
      return;
    }

    const img = new Image();
    img.src = url;
    img.onload = () => {
      const w = state.booth.width;
      const ratio = img.height / img.width;
      const h = w * ratio;
      state.booth.url = url;
      // 放置在右侧 1/3 位置（也就是画布 2/3 处扣除中心偏移）
      state.booth.x = (state.canvas.width / 3) * 2 - (w / 2);
      // 距离底边 40px
      state.booth.y = state.canvas.height - h - 40;
      renderBooth();
    };
  };

  dom.boothSelect.addEventListener('change', (e) => {
    setBooth(e.target.value);
  });

  dom.boothScale.addEventListener('input', (e) => {
    state.booth.width = parseInt(e.target.value);
    if (state.booth.url) {
      const el = dom.boothLayer.querySelector('.booth-element');
      if (el) el.style.width = `${state.booth.width}px`;
    }
  });

  // 图片上传逻辑
  const uploadArea = document.getElementById('upload-area');
  const fileInput = document.getElementById('image-upload');
  const layersContainer = document.getElementById('image-layers');

  uploadArea.addEventListener('click', () => fileInput.click());
  
  fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const url = ev.target.result;
        addImage(url, file.name);
      };
      reader.readAsDataURL(file);
    });
  });

  let imgIdSeq = 0;
  const addImage = (url, name) => {
    const id = imgIdSeq++;
    const imgObj = { id, url, name, x: state.canvas.width/2 - 150, y: state.canvas.height/2 - 150, width: 300, zIndex: 10 };
    state.images.push(imgObj);
    
    // Render Layer DOM
    const div = document.createElement('div');
    div.className = 'draggable-img';
    div.style.left = `${imgObj.x}px`;
    div.style.top = `${imgObj.y}px`;
    div.style.width = `${imgObj.width}px`;
    div.style.zIndex = imgObj.zIndex;
    div.id = `img-layer-${id}`;
    
    const img = document.createElement('img');
    img.src = url;
    div.appendChild(img);
    
    div.addEventListener('mousedown', (e) => startDrag(e, div, imgObj));
    layersContainer.appendChild(div);

    // Update List
    renderImageList();
  };

  const renderImageList = () => {
    const list = document.getElementById('image-list');
    list.innerHTML = '';
    state.images.forEach(img => {
      const item = document.createElement('div');
      item.className = 'image-item';
      item.innerHTML = `
        <img src="${img.url}">
        <div class="info" style="display: flex; flex-direction: column; overflow: hidden; width: 100%;">
          <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 6px;">${img.name}</div>
          <input type="range" class="img-scale-slider" data-id="${img.id}" min="20" max="800" value="${img.width}" style="width: 100%; margin: 0; height: 16px;">
        </div>
        <div class="actions">
          <button class="icon-btn del-btn" data-id="${img.id}"><i data-lucide="trash-2"></i></button>
        </div>
      `;
      list.appendChild(item);
    });
    lucide.createIcons();
    
    list.querySelectorAll('.img-scale-slider').forEach(slider => {
      slider.addEventListener('input', (e) => {
        const id = parseInt(e.currentTarget.getAttribute('data-id'));
        const imgObj = state.images.find(i => i.id === id);
        if(imgObj) {
          imgObj.width = parseInt(e.target.value);
          const domLayer = document.getElementById(`img-layer-${id}`);
          if(domLayer) domLayer.style.width = `${imgObj.width}px`;
        }
      });
    });

    list.querySelectorAll('.del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.getAttribute('data-id'));
        state.images = state.images.filter(i => i.id !== id);
        const domLayer = document.getElementById(`img-layer-${id}`);
        if(domLayer) domLayer.remove();
        renderImageList();
      });
    });
  };

  // 辅助线切换
  document.getElementById('toggle-guides').addEventListener('change', (e) => {
    state.showGuides = e.target.checked;
    if(state.showGuides) dom.canvas.classList.add('guides-active');
    else dom.canvas.classList.remove('guides-active');
  });

  // 缩放控制
  document.getElementById('zoom-in').addEventListener('click', () => {
    state.canvas.scale = Math.min(state.canvas.scale + 0.1, 2);
    updateViewportTransform();
  });
  document.getElementById('zoom-out').addEventListener('click', () => {
    state.canvas.scale = Math.max(state.canvas.scale - 0.1, 0.2);
    updateViewportTransform();
  });
  document.getElementById('zoom-fit').addEventListener('click', renderCanvasSize);

  // 导出图片功能 (PNG / JPG)
  const exportImage = async (format) => {
    // 隐藏辅助线
    dom.canvas.classList.remove('guides-active');
    
    const originalTransform = dom.viewport.style.transform;
    dom.viewport.style.transform = 'scale(1)'; // 必须在100%下截图才不会模糊
    
    const btn = document.getElementById(`modal-export-${format}`);
    const originalHtml = btn.innerHTML;
    
    try {
      btn.innerHTML = '<i data-lucide="loader"></i> 渲染中...';
      
      const canvas = await html2canvas(dom.canvas, {
        scale: 2, // 提高导出质量 (高清)
        useCORS: true,
        // 如果是JPG，设置白底，防止变黑; PNG则支持透明
        backgroundColor: (format === 'jpg') ? '#ffffff' : null
      });

      const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const fileExt = format;
      const dataUrl = canvas.toDataURL(mimeType, 1.0);

      const link = document.createElement('a');
      link.download = `Banner_${new Date().getTime()}.${fileExt}`;
      link.href = dataUrl;
      link.click();
      
    } catch(err) {
      alert("导出失败: " + err);
    } finally {
      // 恢复状态
      dom.viewport.style.transform = originalTransform;
      if(state.showGuides) dom.canvas.classList.add('guides-active');
      btn.innerHTML = originalHtml;
      lucide.createIcons();
      document.getElementById('export-modal').style.display = 'none'; // 导出完关闭弹窗
    }
  };

  const exportModal = document.getElementById('export-modal');
  const closeExportModal = document.getElementById('close-export-modal');
  
  document.getElementById('btn-export').addEventListener('click', () => {
    exportModal.style.display = 'flex';
  });
  
  closeExportModal.addEventListener('click', () => {
    exportModal.style.display = 'none';
  });
  
  exportModal.addEventListener('click', (e) => {
    if (e.target === exportModal) {
      exportModal.style.display = 'none';
    }
  });

  document.getElementById('modal-export-png').addEventListener('click', () => exportImage('png'));
  document.getElementById('modal-export-jpg').addEventListener('click', () => exportImage('jpg'));

  // Quill 编辑器初始化
  const quillOptions = {
    theme: 'snow',
    modules: {
      toolbar: [
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'color': [] }, { 'background': [] }],
        ['clean']
      ]
    }
  };
  
  const quillTitle = new Quill('#editor-title', quillOptions);
  quillTitle.root.innerHTML = state.texts.title.text;
  quillTitle.on('text-change', () => {
    state.texts.title.text = quillTitle.root.innerHTML;
    renderTexts();
  });

  const quillSubtitle = new Quill('#editor-subtitle', quillOptions);
  quillSubtitle.root.innerHTML = state.texts.subtitle.text;
  quillSubtitle.on('text-change', () => {
    state.texts.subtitle.text = quillSubtitle.root.innerHTML;
    renderTexts();
  });

  // Init
  window.addEventListener('resize', debounce(renderCanvasSize, 100));
  dom.boothSelect.value = state.booth.url;
  renderCanvasSize();
  renderBackground();
  setBooth(state.booth.url);
  renderTexts();
});
