// ==UserScript==
// @name         ChatGPT · Chat Thinking / Pro
// @namespace    local.sol.retry
// @version      0.4.0
// @description  保持 Chat 模型及强度，手动选择原生模型可退出。重试菜单只影响单次。
// @match        https://chatgpt.com/*
// @run-at       document-start
// @sandbox      raw
// @grant        none
// @noframes
// @updateURL    none
// @downloadURL  none
// ==/UserScript==
(() => {
  'use strict';
  const original=window.fetch;
  const modes={
    mid:['6.2 Thinking · 中','gpt-6-2-thinking','standard'],
    high:['6.2 Thinking · 高','gpt-6-2-thinking','extended'],
    max:['6.2 Thinking · 极高','gpt-6-2-thinking','xhigh'],
    pro:['6 Pro','gpt-6-pro']
  };
  const key='local.sol.chat.choice.v3';
  const path=()=>location.pathname;
  const allowed=()=>/^\/(?:c\/[a-f0-9-]+\/?)?$/i.test(path());
  let mode='',once,toast,style;
  function read(){
    try{const value=localStorage.getItem(key);mode=Object.hasOwn(modes,value)?value:''}catch{}
  }
  read();
  function note(s){
    toast?.remove();
    const el=toast=document.createElement('div');
    el.setAttribute('role','status');
    el.style.cssText='position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#183736;color:white;padding:11px 16px;border-radius:14px;max-width:85vw;font:14px/1.6 system-ui;pointer-events:none';
    el.textContent=s;
    document.body.append(el);
    setTimeout(()=>el.remove(),4000);
  }
  function setMode(value){
    mode=value;
    try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)}
    catch{note('浏览器未允许保存，选择只在本页生效')}
    render();
  }
  function clearOnce(){clearTimeout(once?.timer);once=null}
  function select(value,retry){
    clearOnce();
    if(retry){
      once={value,path:path(),until:Date.now()+8000,timer:setTimeout(()=>{clearOnce();note('未匹配重试，请检查回复')},8000)};
      retry.click();
    }else{
      setMode(value);
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      note(value?'已保持 Chat '+modes[value][0]:'已恢复网页选择');
    }
  }
  for(const event of ['pagehide','popstate'])window.addEventListener(event,clearOnce);
  window.addEventListener('storage',e=>{if(!e.key||e.key===key){read();render()}});
  window.addEventListener('pageshow',()=>{read();render()});
  function native(e){
    if(!mode||!e.isTrusted||!allowed())return;
    const el=e.target.closest?.('[role=menuitemradio],[role=slider],[role=menuitem]');
    if(!el||el.closest('[data-sol-retry]'))return;
    const menu=el.closest('[role=menu]');
    if(!menu)return;
    const inPicker=menu.querySelector('[data-sol-picker]') || /旧版模型|Older models/i.test(menu.getAttribute('aria-label')||'') ||
      document.querySelector('[role=menu] [data-sol-picker]') && /^GPT-/i.test(el.textContent.trim());
    if(!inPicker)return;
    const slider=el.matches('[role=slider]')||el.querySelector('[role=slider]');
    if(el.matches('[aria-disabled=true],[disabled]'))return;
    if(e.type==='keydown' && !(slider?/^(ArrowLeft|ArrowRight|Home|End|ArrowUp|ArrowDown)$/:/^(Enter| )$/).test(e.key))return;
    if(e.type==='pointerdown'&&!slider)return;
    if(slider||el.matches('[role=menuitemradio]')||/重置为默认|Reset to default/i.test(el.getAttribute('aria-label')||el.textContent)){
      setMode('');note('已切回网页原生模型');
    }
  }
  for(const event of ['pointerdown','click','keydown'])document.addEventListener(event,native,true);
  window.fetch=function(input,init){
    const pass=()=>original.call(this,input,init);
    if(!allowed() || !(mode||once))return pass();
    let url;
    try{url=new URL(input instanceof Request?input.url:input,location.href)}catch{return pass()}
    if(url.origin!==location.origin || !/^\/backend-api\/(?:f\/)?conversation\/?$/.test(url.pathname) ||
      (init?.method||input?.method||'GET').toUpperCase()!=='POST')return pass();
    const here=path(),temp=once;
    clearOnce();
    function forward(raw){
      let body;
      try{body=JSON.parse(raw)}catch{}
      const id=here.split('/')[2];
      const same=id?body?.conversation_id===id:!body?.conversation_id;
      const variant=body?.action==='variant';
      const kind=variant || body?.action==='next' && Array.isArray(body.messages) && body.messages.some(m=>m?.author?.role==='user');
      if(!same || !kind || here!==path() || typeof body?.model!=='string'){
        note('未匹配，使用网页原请求');return pass();
      }
      const value=variant && temp && temp.path===here && Date.now()<=temp.until ? temp.value : mode;
      if(!value)return pass();
      const [label,model,effort]=modes[value];
      body.model=model;
      if(effort)body.thinking_effort=effort;else delete body.thinking_effort;
      return original.call(this,input,{...init,body:JSON.stringify(body)}).then(r=>{
        if(!r.ok)note('Chat '+label+' 请求返回 '+r.status+'，未自动重发');
        return r;
      });
    }
    if(typeof init?.body==='string')return forward(init.body);
    if(input instanceof Request && init?.body==null && !input.bodyUsed){
      let copy;
      try{copy=input.clone()}catch{return forward(null)}
      return copy.text().then(forward,()=>forward(null));
    }
    return forward(null);
  };
  function render(){
    if(!document.head)return;
    if(!style){
      style=document.createElement('style');
      style.textContent='button[data-sol-label]>*{display:none!important}button[data-sol-label]{font-size:0!important;width:auto!important;max-width:none!important;color:#0d8973!important}button[data-sol-label]::before{content:attr(data-sol-label);font:600 13px system-ui;white-space:nowrap;color:light-dark(#096954,#65e4c2)} [data-sol-choice][aria-pressed=true]{color:light-dark(#096954,#65e4c2)!important;background:#12856814!important;font-weight:600!important} [data-sol-retry] button:hover,[data-sol-retry] button:focus-visible{background:#8882!important}';
      document.head.append(style);
    }
    const label=allowed()&&mode?'Chat '+modes[mode][0]+' ▾':'';
    for(const el of document.querySelectorAll('button[aria-label="选择 ChatGPT 模型"],button[aria-label="Choose ChatGPT model"],button[aria-label="Select ChatGPT model"],button[data-sol-label]')){
      if(label){if(el.dataset.solLabel!==label)el.dataset.solLabel=label}
      else delete el.dataset.solLabel;
    }
    for(const b of document.querySelectorAll('[data-sol-choice]'))b.setAttribute('aria-pressed',String(b.dataset.solChoice===mode));
  }
  function scan(){
    render();
    if(!allowed())return;
    for(const menu of document.querySelectorAll('[role=menu]')){
      if(menu.querySelector('[data-sol-retry]') || menu.dataset.state==='closed')continue;
      const items=[...menu.querySelectorAll('[role=menuitem]')];
      const picker=menu.querySelector('[role=slider]') && /Sol|Astra|Luna|Terra/.test(menu.textContent);
      const retry=items.find(i=>/^(重试|重新生成|Retry|Try again|Regenerate)$/i.test(i.textContent.trim()));
      if(!picker && (!retry || retry.matches('[aria-disabled=true],[aria-haspopup=menu],[disabled]') ||
        !items.some(i=>/创建分支|Branch in new chat/i.test(i.textContent))))continue;
      const group=document.createElement('div');
      group.dataset.solRetry='1';
      if(picker)group.dataset.solPicker='1';
      group.style.cssText='padding:4px;border-top:1px solid #8884;position:relative;z-index:2';
      for(const value of (picker?[...Object.keys(modes),'']:Object.keys(modes))){
        const [label,model]=modes[value]||['使用网页原生模型','取消保持'];
        const b=document.createElement('button');
        b.type='button';
        b.textContent=value?(picker?'Chat ':'重试 · Chat ')+label:label;
        if(picker){b.dataset.solChoice=value;b.setAttribute('aria-pressed',String(value===mode))}
        b.title=model+(picker?' · 持续生效':' · 仅本次');
        b.style.cssText='display:block;width:100%;padding:7px 10px;color:inherit;background:transparent;text-align:left;border:0;border-radius:10px;cursor:pointer;font:14px system-ui';
        b.onclick=e=>{
          e.preventDefault();e.stopPropagation();
          if(e.isTrusted && allowed() && b.isConnected)select(value,retry);
        };
        group.append(b);
      }
      if(picker)menu.append(group);else retry.after(group);
    }
  }
  let queued=false;
  new MutationObserver(()=>{
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;scan()})}
  }).observe(document,{subtree:true,childList:true});
  scan();
})();
