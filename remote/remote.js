/* Purely local phone companion UI. The only adapter is a demo transport. */
(() => {
  'use strict';
  const { channels, minutes, createDemoTransport } = window.FamilyTVRemoteModel;
  const transport = createDemoTransport();
  const $ = id => document.getElementById(id);
  const ui = { page: 'albums', sheet: null, album: null, mediaFilter: null, lastChannel: 3, opener: null };
  const media = { photos: [], videos: [] };
  let state = transport.snapshot();
  const mediaInput = $('phoneMedia');
  const sheet = $('sheet');
  const title = $('sheetTitle');
  const body = $('sheetBody');
  const icon = (name, size = '') => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class', ('icon ' + size).trim()); svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#i-' + name); svg.append(use); return svg;
  };
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  };
  const button = (label, style, action) => {
    const element = node('button',style,label); element.type = 'button';
    element.addEventListener('click',action); return element;
  };
  const currentChannel = () => channels.find(c => c.id === state.channel);
  const channelLabel = channel => 'CH ' + String(channel).padStart(2,'0');
  const announce = text => { $('announcement').textContent = text; };
  function showPage(page, focus = false) {
    if (!['albums','remote','settings'].includes(page)) return;
    ui.page = page;
    ['albums','remote','settings'].forEach(name => { $(name+'Page').hidden = name !== page; });
    document.querySelectorAll('[data-page]').forEach(btn => {
      if (btn.dataset.page === page) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    if (focus) {
      const heading = $(page+'Title');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  function openSheet(heading, kind) {
    if (!sheet.open) {
      ui.opener = document.activeElement;
      if (typeof sheet.showModal === 'function') sheet.showModal();
      else sheet.setAttribute('open','');
    }
    ui.sheet = kind;
    title.textContent = heading; body.replaceChildren();
    return body;
  }
  function cleanupSheet() {
    ui.sheet = null; ui.album = null; body.replaceChildren();
    if (ui.opener instanceof HTMLElement && document.contains(ui.opener)) ui.opener.focus({preventScroll:true});
    ui.opener = null;
  }
  function closeSheet() {
    if (!sheet.open) return;
    if (typeof sheet.close === 'function') sheet.close();
    else { sheet.removeAttribute('open'); cleanupSheet(); }
  }
  $('closeSheet').addEventListener('click',closeSheet);
  sheet.addEventListener('close',cleanupSheet);
  sheet.addEventListener('click',event => { if (event.target === sheet) closeSheet(); });
  function beginDemo(channel = 3) {
    if (transport.startDemo(channel)) {
      closeSheet(); showPage('remote');
      announce('Local demo started. No TV connected.');
    }
  }
  function send(action,value) { return transport.send(action,value); }
  function selectScene(channelId) {
    const channel = channels.find(c => c.id === channelId);
    if (!channel || channel.kind !== 'living') return;
    if (state.mode === 'demo' && state.powered) {
      send('channel',channelId); showPage('remote');
      announce('Demo channel ' + channel.name); return;
    }
    const panel = openSheet(channel.name,'scene');
    const img = node('img','sheet-art'); img.src = channel.image; img.alt = channel.name + ', example painted landscape'; panel.append(img);
    panel.append(node('p',null,channelLabel(channel.id) + ' · Living picture'));
    panel.append(node('p','help','This is a still-image preview on your phone. No TV is connected, and the interactive camera scene is not running here.'));
    panel.append(button('Preview remote on this channel','brass full',() => beginDemo(channel.id)));
  }
  function mediaElement(entry, detailed = false) {
    let element;
    if (entry.kind === 'photos') {
      element = document.createElement('img'); element.src = entry.url;
      element.alt = detailed ? entry.name : '';
      element.addEventListener('error',() => {
        if (detailed) element.replaceWith(node('p','help','This photo format cannot be previewed by your browser.'));
      },{once:true});
    } else {
      element = document.createElement('video'); element.src = entry.url;
      element.preload = 'metadata'; element.controls = detailed; element.muted = !detailed;
      element.playsInline = true;
      element.setAttribute('aria-label',entry.name);
      element.addEventListener('error',() => {
        if (detailed) element.replaceWith(node('p','help','This video format cannot be previewed by your browser.'));
      },{once:true});
    }
    return element;
  }
  function renderAlbumThumbs() {
    ['photos','videos'].forEach(kind => {
      const isPhoto = kind === 'photos';
      const list = media[kind];
      const thumb = $(isPhoto ? 'photoThumb' : 'videoThumb');
      thumb.replaceChildren();
      if (list.length) thumb.append(mediaElement(list[0]));
      else thumb.append(icon(isPhoto?'photo':'play','lg'));
      $(isPhoto ? 'photoCount' : 'videoCount').textContent =
        (isPhoto ? 'Photos' : 'Videos') + ' · ' + (list.length || 'Empty');
    });
    const count = media.photos.length + media.videos.length;
    $('mediaSummary').textContent = count
      ? count + ' local ' + (count===1?'selection':'selections') + ' in this session.'
      : 'No media selected on this phone.';
    $('clearMedia').disabled = count === 0;
  }
  function openPicker(kind = null) {
    ui.mediaFilter = kind;
    mediaInput.accept = kind === 'photos' ? 'image/*' : kind === 'videos' ? 'video/*' : 'image/*,video/*';
    mediaInput.value = ''; 
    mediaInput.click();
  }
  function removeMedia(entry) {
    const list = media[entry.kind], i = list.indexOf(entry);
    if (i !== -1) { list.splice(i,1); URL.revokeObjectURL(entry.url); }
    renderAlbumThumbs(); renderRemote();
    if (ui.sheet === 'album') renderAlbum(ui.album);
    announce('Removed local preview.');
  }
  function renderAlbum(kind) {
    const name = kind === 'photos' ? 'Family memories' : 'Family videos';
    const panel = openSheet(name,'album'); ui.album = kind;
    panel.append(node('p','help','Only files you choose on this phone appear here. This does not upload, store, or transfer media.'));
    if (media[kind].length) {
      const gallery = node('div','gallery-list');
      media[kind].forEach(entry => {
        const item = node('article','media-item');
        item.append(mediaElement(entry,true),node('p',null,entry.name));
        item.append(button('Remove preview','remove',() => removeMedia(entry)));
        gallery.append(item);
      });
      panel.append(gallery);
    } else panel.append(node('p','help','This album is empty.'));
    panel.append(button(kind==='photos'?'Choose photos':'Choose videos','brass full',() => openPicker(kind)));
    const channel = kind==='photos'?1:2;
    panel.append(button('Preview remote on this album','brown full',() => {
      if (state.mode==='demo' && state.powered) { send('channel',channel); closeSheet(); showPage('remote'); }
      else beginDemo(channel);
    }));
  }
  function allAlbums() {
    const panel = openSheet('Your albums','all');
    panel.append(node('p','help','These albums show media selected locally on this phone. They are separate from the tablet’s albums.'));
    panel.append(button('Family memories · ' + media.photos.length,'option',() => renderAlbum('photos')));
    panel.append(button('Family videos · ' + media.videos.length,'option',() => renderAlbum('videos')));
  }
  mediaInput.addEventListener('change',() => {
    const files = Array.from(mediaInput.files || []);
    let added=0, skipped=0;
    files.forEach(file => {
      const kind = file.type.startsWith('image/')?'photos':file.type.startsWith('video/')?'videos':null;
      if (!kind || (ui.mediaFilter && ui.mediaFilter!==kind)) { skipped++; return; }
      media[kind].push({ name: file.name, kind, url: URL.createObjectURL(file) }); added++;
    });
    mediaInput.value = '';
    renderAlbumThumbs(); renderRemote();
    if (ui.sheet === 'album') renderAlbum(ui.album);
    announce(added + ' media ' + (added===1?'preview':'previews') + ' added locally.' + (skipped?' Some unsupported selections were skipped.':''));
    if (!ui.sheet && added) {
      const panel = openSheet('Local previews','added');
      panel.append(node('p',null,added + ' local ' + (added===1?'selection':'selections') + ' added. Nothing was uploaded.'));
      if (skipped) panel.append(node('p','help','Some unsupported selections were skipped.'));
      panel.append(button('Open family memories','brass full',() => renderAlbum('photos')));
      panel.append(button('Open family videos','brown full',() => renderAlbum('videos')));
    }
  });
  function clearMedia() {
    media.photos.concat(media.videos).forEach(entry => URL.revokeObjectURL(entry.url));
    media.photos = []; media.videos = [];
    renderAlbumThumbs(); renderRemote(); closeSheet(); announce('All local media previews cleared.');
  }
  function confirmClear() {
    const panel = openSheet('Clear previews?','confirm');
    panel.append(node('p',null,'Remove all media previews selected here? Your original photos and videos will not be changed.'));
    panel.append(button('Clear local previews','brass full',clearMedia));
    panel.append(button('Cancel','brown full',closeSheet));
  }
  function showSleep() {
    const panel = openSheet('Sleep timer','sleep');
    panel.append(node('p','help','This timer turns off the picture in the local demo only.'));
    minutes.forEach(value => {
      const choice = button(value ? value+' minutes' : 'Off', 'option' + (value===state.sleep?' active':''),() => {
        send('sleep',value);closeSheet();
        announce(value ? 'Demo sleep timer set for '+value+' minutes.' : 'Demo sleep timer off.');
      });
      if (value===state.sleep) choice.append(icon('check'));
      panel.append(choice);
    });
  }
  function showLook() {
    const panel = openSheet('Look around','look');
    const img = node('img','sheet-art'); img.src = currentChannel().image;
    img.alt = currentChannel().name + ' still image'; img.style.height = '145px'; img.style.objectFit='cover';
    function updateAngle() { img.style.objectPosition = (50+state.look*20)+'% 50%'; }
    updateAngle(); panel.append(img);
    panel.append(node('p','help','Pan the still-image crop to preview the control. No 3D rendering, motion tracking, or camera access happens on the phone.'));
    panel.append(button('Look left','option',() => { send('look',-1); updateAngle(); }));
    panel.append(button('Center view','option',() => { send('look',0); updateAngle(); }));
    panel.append(button('Look right','option',() => { send('look',1); updateAngle(); }));
  }
  function renderConnection() {
    const demo = state.mode==='demo';
    ['albumsStatus','remoteStatus','settingsStatus'].forEach(id => {
      const line = $(id); line.classList.toggle('demo',demo);
      line.querySelector('.connection-text').textContent = demo ? 'Demo · no TV connected' : 'No TV connected';
    });
    $('settingsPreview').hidden = demo;
    $('endDemo').hidden = !demo;
  }
  function setRemoteImage(channel) {
    const art = $('remoteArt'), holder = $('previewPlaceholder');
    const entry = channel.kind==='photos' ? media.photos[0] : null;
    const source = channel.image || (entry && entry.url);
    art.hidden = !source;
    holder.hidden = !!source;
    if (source) {
      if (art.getAttribute('src') !== source) art.setAttribute('src',source);
      art.alt = channel.name + ' still-image preview';
      art.style.objectPosition = (50+state.look*20)+'% 50%';
    } else {
      art.removeAttribute('src');
      holder.replaceChildren(icon(channel.kind==='videos'?'play':'photo','xl'),
        node('span',null,media[channel.kind]?.length ? 'Local album preview' : 'Empty local album'));
    }
  }
  function renderRemote() {
    const demo = state.mode==='demo';
    const usable = demo && state.powered;
    const channel = currentChannel();
    $('previewBanner').hidden = demo;
    $('pictureState').textContent = !demo ? 'Preview only' : state.powered ? 'Picture on' : 'Picture off';
    $('power').disabled = !demo;
    $('power').setAttribute('aria-pressed',String(demo && state.powered));
    $('power').setAttribute('aria-label','Turn demo picture '+(state.powered?'off':'on'));
    $('previous').disabled = $('next').disabled = $('pause').disabled = $('mute').disabled = $('volume').disabled = $('sleep').disabled = !usable;
    $('look').disabled = !usable || channel.kind !== 'living';
    setRemoteImage(channel);
    $('previewOff').hidden = !demo || state.powered;
    $('remoteChannelName').textContent = channel.name;
    $('remoteChannelInfo').textContent = channelLabel(channel.id)+' · '+(!demo?'Example channel':state.paused?'Demo paused':'Demo preview');
    const digit = String(channel.id).padStart(2,'0');
    $('channelNumber').textContent = digit;
    if (ui.lastChannel!==channel.id) {
      const display = $('channelNumber').parentElement;
      display.classList.remove('bump'); void display.offsetWidth; display.classList.add('bump');
      ui.lastChannel=channel.id;
    }
    $('pause').querySelector('span').textContent = state.paused?'Resume':'Pause';
    $('pause').querySelector('use').setAttribute('href',state.paused?'#i-play':'#i-pause');
    $('pause').setAttribute('aria-pressed',String(state.paused));
    $('mute').querySelector('span').textContent = state.muted?'Unmute':'Mute';
    $('mute').querySelector('use').setAttribute('href',state.muted?'#i-sound':'#i-mute');
    $('mute').setAttribute('aria-pressed',String(state.muted));
    $('volume').value = String(state.volume); $('volume').style.setProperty('--fill',state.volume+'%');
    $('volumeValue').value = state.volume+'%';
    $('sleepLabel').textContent = state.sleep ? state.sleep+' min' : 'Off';
    $('remoteHelp').textContent = demo
      ? 'Local demo only. Look around is available on living-picture channels. No commands go to a TV.'
      : 'Start a local preview to try channel, picture, and sound controls. Pairing and TV commands are not implemented.';
  }
  transport.subscribe(nextState => {
    state = nextState;
    renderConnection(); renderRemote();
  });
  $('previewRemote').addEventListener('click',()=>beginDemo(state.channel));
  $('settingsPreview').addEventListener('click',()=>beginDemo(state.channel));
  $('endDemo').addEventListener('click',()=>{transport.disconnect();announce('Demo ended. No TV connected.');});
  $('power').addEventListener('click',()=>send('power'));
  $('previous').addEventListener('click',()=>send('previous'));
  $('next').addEventListener('click',()=>send('next'));
  $('pause').addEventListener('click',()=>send('pause'));
  $('mute').addEventListener('click',()=>send('mute'));
  $('volume').addEventListener('input',event=>send('volume',Number(event.target.value)));
  $('sleep').addEventListener('click',showSleep);
  $('look').addEventListener('click',showLook);
  $('addMedia').addEventListener('click',()=>openPicker());
  $('seeAll').addEventListener('click',allAlbums);
  $('clearMedia').addEventListener('click',confirmClear);
  document.querySelectorAll('[data-page]').forEach(btn=>btn.addEventListener('click',()=>showPage(btn.dataset.page)));
  document.querySelectorAll('[data-album]').forEach(btn=>btn.addEventListener('click',()=>renderAlbum(btn.dataset.album)));
  document.querySelectorAll('[data-channel]').forEach(btn=>btn.addEventListener('click',()=>selectScene(Number(btn.dataset.channel))));
  // Keyboard shortcuts affect only the demo, and never steal slider/dialog input.
  document.addEventListener('keydown',event=>{
    if (state.mode!=='demo'||ui.page!=='remote'||sheet.open||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('button,input,textarea,select,a,[contenteditable]')) return;
    if (event.key==='ArrowLeft'||event.key==='ArrowRight') {
      event.preventDefault();send(event.key==='ArrowLeft'?'previous':'next');
    }
  });
  const timer = window.setInterval(()=>transport.tick(),1000);
  window.addEventListener('pagehide',event => {
    if (event.persisted) return;
    clearInterval(timer);
    media.photos.concat(media.videos).forEach(entry=>URL.revokeObjectURL(entry.url));
  });
  renderAlbumThumbs();
})();
