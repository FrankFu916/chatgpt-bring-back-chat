// ==UserScript==
// @name         ChatGPT · Chat Thinking / Pro
// @name:en      ChatGPT – Bring Back Chat Mode
// @name:zh-CN   ChatGPT 找回 Chat 模式
// @name:zh-TW   ChatGPT 找回 Chat 模式
// @namespace    local.sol.retry
// @version      0.6.1
// @description  在 ChatGPT 网页版重新选择 Chat Thinking 或 Chat Pro，保留推理档位，查看每条回复的模型编号。
// @description:en Choose Chat Thinking or Chat Pro again in ChatGPT. Keep your reasoning effort and check the model ID on each reply.
// @license      MIT
// @homepageURL  https://github.com/FrankFu916/chatgpt-bring-back-chat
// @match        https://chatgpt.com/*
// @run-at       document-start
// @sandbox      raw
// @grant        none
// @noframes
// @updateURL    none
// @downloadURL  none
// ==/UserScript==
/*
MIT License

Copyright (c) 2026 Sol Chat Picker contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
;(() => {
  'use strict';
  const langKey='local.sol.chat.language.v1';
  const changes=new Set();
  const supported=value=>/^(zh|en)$/i.test(value||'');
  const base=value=>String(value||'').trim().toLowerCase().split(/[-_]/)[0];
  function preference(){
    try{
      const saved=localStorage.getItem(langKey);
      if(saved==='zh'||saved==='en')return saved;
    }catch{}
    return 'auto';
  }
  let choice=preference();
  function detect(){
    if(choice!=='auto')return choice;
    const site=base(document.documentElement?.lang);
    if(supported(site))return site;
    return [navigator.language,...(navigator.languages||[])].map(base).find(supported)||'en';
  }
  let lang=detect();
  const tr=(zh,en)=>lang==='zh'?zh:en;
  function refreshLanguage(next=choice){
    const previous=choice;
    choice=next;
    const detected=detect();
    if(detected===lang && previous===choice)return;
    lang=detected;
    for(const refresh of changes)refresh();
  }
  function setLanguage(value){
    refreshLanguage(value);
    try{
      if(value==='auto')localStorage.removeItem(langKey);
      else localStorage.setItem(langKey,value);
      return true;
    }catch{return false}
  }
  // The page can set lang after document-start or change it in place.
  function watchLanguage(){
    if(!document.documentElement)return;
    new MutationObserver(()=>refreshLanguage()).observe(document.documentElement,
      {attributes:true,attributeFilter:['lang']});
    refreshLanguage();
  }
  if(document.documentElement)watchLanguage();
  else document.addEventListener('DOMContentLoaded',watchLanguage,{once:true});
  window.addEventListener('languagechange',()=>refreshLanguage());
  window.addEventListener('storage',e=>{
    if(!e.key||e.key===langKey)refreshLanguage(preference());
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshLanguage(preference())});

  // Project URLs can include a human-readable slug after the project ID.
  // Keep the project ID and the conversation ID separate, including on first send.
  function chatRoute(pathname=location.pathname){
    if(pathname==='/')return {};
    const chat=pathname.match(/^\/c\/([a-f0-9-]+)\/?$/i);
    if(chat)return {cid:chat[1]};
    const project=pathname.match(/^\/g\/(g-p-[a-z0-9]+)(?:-[^/]+)?\/(?:project|c\/([a-f0-9-]+))\/?$/i);
    if(project)return {project:project[1],cid:project[2]};
    return null;
  }
  const allowed=()=>chatRoute()!==null;
  const current=()=>chatRoute()?.cid;
  function onNavigation(update){
    window.addEventListener('popstate',update);
    window.navigation?.addEventListener('currententrychange',update);
  }
;(() => {
  'use strict';
  // Only keep routing fields in memory. No transcript, cookies or request headers.
  const fetchPage=window.fetch, messages=new Map(), pending=new Set();
  const fields=['model_slug','resolved_model_slug','thinking_effort','reasoning_effort',
    'product_experience','requested_model_experience','harness','runtime_source',
    'did_auto_switch_to_reasoning','chat_work_merge_enabled'];
  const valid=x=>typeof x==='string' && /^[\w.:-]{1,130}$/.test(x);
  const pick=(target,src,keys=fields)=>{
    if(!src)return;
    for(const k of keys){
      const v=src[k];
      if(valid(v)||typeof v==='boolean'||v===null)target[k]=v;
    }
  };
  const seen=(map,k,v,limit=2500)=>{
    if(!valid(k))return;
    map.set(k,v);
    if(map.size>limit)map.delete(map.keys().next().value);
  };
  function message(m,t,cid){
    if(!valid(m?.id)||m.author?.role!=='assistant')return;
    const md=m.metadata||{};
    if(md.is_visually_hidden_from_conversation)return;
    let r=messages.get(m.id);
    if(!r){r={id:m.id,meta:{},saved:{}};seen(messages,m.id,r)}
    if(valid(cid))r.cid=cid;
    if(t){
      r.turn=t;
      t.last=r;
      seen(t.ids,m.id,true,80);
      pick(r.meta,md);
    }else pick(r.saved,md);
    queue();
    return r;
  }
  function historyData(j,cid){
    if(j?.conversation_id && j.conversation_id!==cid)return;
    if(Array.isArray(j?.messages))for(const m of j.messages)message(m.message||m,null,cid);
    if(j?.mapping)for(const n of Object.values(j.mapping))message(n?.message,null,cid);
  }
  function event(x,t){
    if(!x||typeof x!=='object')return;
    if(Array.isArray(x)){x.forEach(y=>event(y,t));return}
    const v=x.v;
    const cid=x.conversation_id||v?.conversation_id;
    if(cid && t.cid && cid!==t.cid)return;
    if(valid(cid))t.cid=cid;
    const m=x.message||v?.message;
    if(m?.author){
      t.last=null;
      if(valid(m.metadata?.request_id))t.rid=m.metadata.request_id;
      if(valid(m.metadata?.turn_exchange_id))t.exchange=m.metadata.turn_exchange_id;
      message(m,t,t.cid);
    }
    if(x.type==='server_ste_metadata'||x.server_ste_metadata){
      const md=x.server_ste_metadata||x.metadata;
      if(!md)return;
      if(t.rid&&md.request_id&&md.request_id!==t.rid)return;
      pick(t.server,md);
      t.ste=true;
      if(valid(md.message_id))t.mid=md.message_id;
      queue();
    }
    if(x.type==='message_stream_complete'){t.ended=true;queue()}
    if(t.last && typeof x.p==='string' && x.p.startsWith('/message/metadata')){
      if(x.p==='/message/metadata')pick(t.last.meta,v);
      else{
        const key=x.p.slice('/message/metadata/'.length);
        if(fields.includes(key))pick(t.last.meta,{[key]:v});
      }
      queue();
    }
    if(Array.isArray(v))v.forEach(y=>event(y,t));
  }
  function parseLine(line,t){
    const s=line.replace(/^data:\s*/,'').trim();
    if(s[0]==='{'||s[0]==='[')try{event(JSON.parse(s),t)}catch{}
  }
  async function stream(response,t){
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf='';
    try{
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        const a=(buf+value).split('\n');buf=a.pop();
        for(const line of a)parseLine(line,t);
        if(buf.length>2097152)buf='';
      }
      if(buf)parseLine(buf,t);
    }finally{reader.releaseLock();queue()}
  }
  function liveContext(body){
    const t={req:{},server:{},ids:new Map()};
    pick(t.req,body,['model','thinking_effort','reasoning_effort','action']);
    if(valid(body?.conversation_id))t.cid=body.conversation_id;
    pending.add(t);
    if(pending.size>8)pending.delete(pending.values().next().value);
    setTimeout(()=>pending.delete(t),15*60*1000);
    return t;
  }
  // Load history from the page's own responses. Do not issue additional requests.
  window.fetch=function(input,init){
    let copy;
    try{
      if(input instanceof Request && init?.body==null && input.method==='POST' && allowed()){
        const target=new URL(input.url);
        if(target.origin===location.origin && /^\/backend-api\/(?:f\/)?conversation\/?$/.test(target.pathname))copy=input.clone();
      }
    }catch{}
    const result=fetchPage.call(this,input,init);
    try{
      const u=new URL(input instanceof Request?input.url:input,location.href);
      if(u.origin!==location.origin || !allowed())return result;
      const method=(init?.method||input?.method||'GET').toUpperCase();
      const match=u.pathname.match(/^\/backend-api\/(?:f\/)?conversations?\/([a-f0-9-]{16,})(?:\/messages)?\/?$/i);
      if(match && method==='GET'){
        result.then(r=>r.ok?r.clone().json().then(j=>historyData(j,match[1])):null).catch(()=>{});
      }else if(method==='POST' && /^\/backend-api\/(?:f\/)?conversation\/?$/.test(u.pathname)){
        let body;
        if(typeof init?.body==='string')try{body=JSON.parse(init.body)}catch{}
        const t=liveContext(body);
        if(copy)copy.json().then(b=>{
          pick(t.req,b,['model','thinking_effort','reasoning_effort','action']);
          if(valid(b.conversation_id))t.cid=b.conversation_id;
          queue();
        }).catch(()=>{});
        result.then(r=>{
          if(!r.ok||!r.body){pending.delete(t);return}
          if(/event-stream|ndjson/.test(r.headers.get('content-type')||''))return stream(r.clone(),t);
        }).catch(()=>{});
      }
    }catch{}
    return result;
  };
  // Only accept socket events tied to a known turn. Never infer a match by time.
  function socketData(e){
    if(!pending.size||!allowed()||typeof e.data!=='string'||e.data.length>2097152)return;
    const cid=current();
    if(!cid)return;
    for(const t of pending){
      if(t.cid!==cid||t.ste)continue;
      const matches=(t.rid&&e.data.includes(t.rid))||(t.exchange&&e.data.includes(t.exchange))||
        [...t.ids.keys()].some(id=>e.data.includes(id));
      if(!matches)continue;
      function walk(x,d=0){
        if(!x||d>9)return;
        if(typeof x==='string'){
          if(x.length>25 && /server_ste_metadata|model_slug/.test(x))
            for(const l of x.split('\n'))try{walk(JSON.parse(l.replace(/^data:\s*/,'')),d+1)}catch{}
          return;
        }
        if(typeof x!=='object'||x.conversation_id&&x.conversation_id!==cid)return;
        if(x.type==='server_ste_metadata'||x.server_ste_metadata||x.message?.author||x.v?.message?.author){event(x,t);return}
        for(const [k,v] of Object.entries(x))if(!['content','parts','text'].includes(k))walk(v,d+1);
      }
      try{walk(JSON.parse(e.data))}catch{}
    }
  }
  if(window.WebSocket){
    const Native=window.WebSocket;
    window.WebSocket=new Proxy(Native,{construct(target,args,newTarget){
      const ws=Reflect.construct(target,args,newTarget);
      try{if(/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/i.test(new URL(ws.url).hostname))
        ws.addEventListener('message',socketData)}catch{}
      return ws;
    }});
  }
  changes.add(queue);
  function describe(r){
    const t=r?.turn, a={...r?.saved,...r?.meta}, s=t?.server||{}, q=t?.req||{};
    const model=a.resolved_model_slug||s.model_slug||a.model_slug;
    const source=a.resolved_model_slug?'resolved_model_slug':s.model_slug?'server_ste_metadata.model_slug':a.model_slug?'assistant.metadata.model_slug':'';
    const effort=a.thinking_effort??s.thinking_effort??a.reasoning_effort??s.reasoning_effort;
    const asked=q.thinking_effort||q.reasoning_effort;
    const compare=(left,right)=>!left||!right?tr('无法比较','Unavailable'):left===right?tr('一致','Match'):tr('不同','Different');
    const label=model||(q.model?tr('请求 · ','Requested · ')+q.model:tr('未记录','Not recorded'));
    const conflict=new Set([a.resolved_model_slug,s.model_slug,a.model_slug].filter(Boolean)).size>1;
    const state=conflict?tr('响应字段有差异','Response fields differ'):compare(q.model,model);
    const env=['product_experience','requested_model_experience','harness','runtime_source','did_auto_switch_to_reasoning','chat_work_merge_enabled'];
    const rows=[
      [tr('来源','Source'),t?tr('实时监测','Live'):r?tr('历史消息','History'):tr('未取得消息元数据','No message metadata')],
      [tr('模型对比','Model comparison'),state],[tr('强度对比','Effort comparison'),compare(asked,effort)],
      [tr('请求','Request')],['model',q.model],['effort',asked],['action',q.action],
      [tr('响应','Response')],[tr('模型编号','Model ID'),model],['effort',effort],[tr('编号来源','ID source'),source||undefined],
      ...env.map(k=>[k,Object.hasOwn(s,k)?s[k]:a[k]]),
      [tr('原始模型字段','Raw model fields')],['resolved_model_slug',a.resolved_model_slug],
      ['server_ste_metadata.model_slug',s.model_slug],['assistant.metadata.model_slug',a.model_slug]
    ];
    return {label,state,rows};
  }
  let anchor,panel,style,queued=false,lastRender='';
  function css(){
    if(style||!document.head)return;
    style=document.createElement('style');
    style.textContent=`
    button[data-sol-slug] {width:max-content!important;inline-size:max-content!important;min-width:max-content!important;flex:0 0 auto!important;height:28px!important;min-height:0!important;aspect-ratio:auto!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font:inherit;font-family:inherit;font-size:12px!important;line-height:18px!important;font-weight:400!important;color:var(--color-text-secondary-ghost,var(--app-color-text-secondary,var(--text-secondary,inherit)))!important;background:none;border:0;padding:4px 5px;margin:0 0 0 2px;max-width:100%;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;cursor:pointer;border-radius:6px;opacity:1}
    [data-sol-slug]:hover,[data-sol-slug][aria-expanded=true]{background:var(--surface-hover,#8882);opacity:1}
    [data-sol-pop]{font-family:inherit;color:var(--app-color-text-primary,var(--text-primary,CanvasText));background:var(--main-surface-primary,var(--color-token-main-surface-primary,Canvas));font-size:13px;font-weight:400;line-height:1.45;position:fixed;inset:auto;box-sizing:border-box;width:min(372px,calc(100vw - 24px));max-height:min(535px,calc(100dvh - 32px));margin:0;border:1px solid #8884;box-shadow:0 6px 34px #0002;border-radius:16px;padding:0 16px 14px;overflow:auto;overscroll-behavior:contain;z-index:2147483646;user-select:text}
    [data-sol-pop] .sol-head {position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:600;min-height:42px;background:inherit}
    [data-sol-pop] button{font:inherit;font-size:19px;line-height:24px;border:0;background:none;color:inherit;cursor:pointer;padding:0 5px}
    [data-sol-pop] h4 {margin:6px 0 3px;padding:7px 0 2px;border-top:1px solid #8883;font:inherit;font-weight:600}
    [data-sol-pop] section {display:grid;grid-template-columns:minmax(0,1.16fr) minmax(0,1fr);gap:8px;align-items:start;padding:2px 0;font-size:12px}
    [data-sol-pop] span{color:var(--color-text-secondary-ghost,var(--app-color-text-secondary,var(--text-secondary,inherit)));overflow-wrap:anywhere}
    [data-sol-pop] b{font-weight:500;text-align:right;overflow-wrap:anywhere;white-space:normal}
    [data-sol-pop] .muted{opacity:.64;font-weight:400}
    [data-sol-pop] .diff{color:light-dark(#994a00,#ffc180)}
    [data-sol-pop] .sol-foot{font-size:11px;opacity:.73;margin-top:9px;line-height:1.6}
    `;
    document.head.append(style);
  }
  function el(tag,text){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    return node;
  }
  function close(){
    anchor?.setAttribute('aria-expanded','false');
    panel?.remove();panel=anchor=null;lastRender='';
  }
  function position(){
    if(!anchor || !panel)return;
    const r=anchor.getBoundingClientRect();
    if(!anchor.isConnected || !r.width || r.top>innerHeight || r.bottom<0){close();return}
    const below=innerHeight-r.bottom-18,above=r.top-18;
    panel.style.maxHeight=Math.min(535,Math.max(above,below))+'px';
    const h=panel.offsetHeight;
    panel.style.left=Math.max(12,Math.min(innerWidth-panel.offsetWidth-12,r.left))+'px';
    panel.style.top=Math.max(10,below>=h||below>=above?r.bottom+6:r.top-h-6)+'px';
  }
  function show(info){
    const json=JSON.stringify(info.rows);
    if(lastRender===json)return;
    lastRender=json;
    panel.lang=lang;
    panel.setAttribute('aria-label',tr('模型详情','Model details'));
    const expanded=panel.querySelector('details')?.open;
    const scroll=panel.scrollTop;
    const head=el('div',tr('模型详情','Model details')),x=el('button','×');
    head.className='sol-head';x.type='button';x.setAttribute('aria-label',tr('关闭模型详情','Close model details'));x.onclick=close;head.append(x);
    panel.replaceChildren(head);
    let dest=panel;
    for(const row of info.rows){
      if(row[0]===tr('原始模型字段','Raw model fields')){
        dest=el('details');dest.style.cssText='margin-top:7px;font-size:12px';
        const summary=el('summary',row[0]);summary.style.cursor='pointer';
        dest.append(summary);dest.open=!!expanded;dest.ontoggle=position;panel.append(dest);continue;
      }
      if(row.length===1){panel.append(el('h4',row[0]));continue}
      const [k,v]=row,section=el('section'),value=el('b',v===undefined?tr('未记录','Not recorded'):String(v));
      if(v===undefined||v===null||v===tr('无法比较','Unavailable'))value.className='muted';
      if(v===tr('不同','Different')||v===tr('响应字段有差异','Response fields differ'))value.className='diff';
      section.append(el('span',k),value);dest.append(section);
    }
    const foot=el('div',tr('只比较可见字段。未记录的请求不参与判断，编号一致也不能验证底层权重。','Only available fields are compared. Matching IDs cannot verify the underlying model weights.'));
    foot.className='sol-foot';panel.append(foot);
    position();
    if(panel)panel.scrollTop=scroll;
  }
  function clicked(e){
    e.preventDefault();e.stopPropagation();
    const b=e.currentTarget;
    if(anchor===b){close();return}
    close();anchor=b;anchor.setAttribute('aria-expanded','true');
    panel=el('div');panel.dataset.solPop='';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',tr('模型详情','Model details'));
    document.body.append(panel);show(describe(record(b.dataset.solSlug)));
  }
  document.addEventListener('pointerdown',e=>{if(panel&&!panel.contains(e.target)&&!anchor.contains(e.target))close()},true);
  document.addEventListener('keydown',e=>{if(panel&&e.key==='Escape'){e.stopPropagation();const a=anchor;close();a?.focus({preventScroll:true})}},true);
  window.addEventListener('resize',position);
  document.addEventListener('scroll',e=>{if(panel&&e.target!==panel)position()},true);
  function record(id){
    const r=messages.get(id);
    if(r?.cid&&current()&&r.cid!==current())return;
    return r;
  }
  function sync(){
    queued=false;css();
    if(!document.body)return;
    const keep=new Set();
    if(allowed())for(const more of document.querySelectorAll('button[aria-label="更多操作"],button[aria-label="More actions" i],button[aria-label="More options" i],button[aria-label="更多動作"],button[aria-label="更多選項"]')){
      const turn=more.closest('[data-turn-key],article[data-testid^="conversation-turn"],[data-testid^="conversation-turn-"]');
      if(!turn)continue;
      const body=turn.querySelector('[data-turn-response="answer"] [data-response-body]')||
        [...turn.querySelectorAll('[data-response-body],[data-message-author-role="assistant"][data-message-id],[data-dil-message-id]')].pop();
      const id=body?.dataset.responseBody||body?.dataset.messageId||body?.dataset.dilMessageId;
      if(!valid(id))continue;
      let b=more.nextElementSibling;
      if(!b?.hasAttribute('data-sol-slug')){
        b=el('button');b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
        b.setAttribute('data-markdown-copy','exclude');b.onclick=clicked;
        more.after(b);
      }
      if(b.dataset.solSlug!==id){
        if(b===anchor)close();
        b.dataset.solSlug=id;
      }
      const info=describe(record(id));
      if(b.textContent!==info.label){
        b.textContent=info.label;
      }
      b.title=tr('查看模型详情','View model details');
      if(b===anchor)show(info);
      keep.add(b);
    }
    for(const b of document.querySelectorAll('[data-sol-slug]'))if(!keep.has(b))b.remove();
    if(anchor&&!keep.has(anchor))close();
  }
  function queue(){if(!queued){queued=true;requestAnimationFrame(sync)}}
  new MutationObserver(queue).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-response-body','data-message-id','data-dil-message-id','data-turn-key']});
  onNavigation(queue);
  queue();
})();
(() => {
  'use strict';
  const original=window.fetch;
  const modes={
    mid:[()=>'6.2 Thinking · '+tr('中','Medium'),'gpt-6-2-thinking','standard'],
    high:[()=>'6.2 Thinking · '+tr('高','High'),'gpt-6-2-thinking','extended'],
    max:[()=>'6.2 Thinking · '+tr('极高','Extra High'),'gpt-6-2-thinking','xhigh'],
    pro:[()=>'6 Pro','gpt-6-pro']
  };
  const modeLabel=value=>modes[value][0]();
  const key='local.sol.chat.choice.v3';
  const path=()=>location.pathname;
  let mode='',once,toast,style;
  function read(){
    try{const value=localStorage.getItem(key);mode=Object.hasOwn(modes,value)?value:''}catch{}
  }
  read();
  function note(s){
    toast?.remove();
    const el=toast=document.createElement('div');
    el.lang=lang;el.setAttribute('role','status');
    el.style.cssText='position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#183736;color:white;padding:11px 16px;border-radius:14px;max-width:85vw;font:14px/1.6 system-ui;pointer-events:none';
    el.textContent=s;
    document.body.append(el);
    setTimeout(()=>el.remove(),4000);
  }
  function setMode(value){
    mode=value;
    try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)}
    catch{note(tr('浏览器未允许保存，选择只在本页生效','Storage unavailable. Your selection applies only to this page.'))}
    render();
  }
  function clearOnce(){clearTimeout(once?.timer);once=null}
  function select(value,retry){
    clearOnce();
    if(retry){
      once={value,path:path(),until:Date.now()+8000,timer:setTimeout(()=>{clearOnce();note(tr('未匹配重试，请检查回复','No matching retry detected. Check the reply.'))},8000)};
      retry.click();
    }else{
      setMode(value);
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      note(value?tr('已保持 Chat ','Saved selection · Chat ')+modeLabel(value):tr('已恢复网页选择','Restored native model selection'));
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
    const inPicker=menu.querySelector('[data-sol-picker]') || /旧版模型|舊版模型|Older models|Legacy models/i.test(menu.getAttribute('aria-label')||'') ||
      document.querySelector('[role=menu] [data-sol-picker]') && /^GPT-/i.test(el.textContent.trim());
    if(!inPicker)return;
    const slider=el.matches('[role=slider]')||el.querySelector('[role=slider]');
    if(el.matches('[aria-disabled=true],[disabled]'))return;
    if(e.type==='keydown' && !(slider?/^(ArrowLeft|ArrowRight|Home|End|ArrowUp|ArrowDown)$/:/^(Enter| )$/).test(e.key))return;
    if(e.type==='pointerdown'&&!slider)return;
    if(slider||el.matches('[role=menuitemradio]')||/重置为默认|重設為預設|Reset to default/i.test(el.getAttribute('aria-label')||el.textContent)){
      setMode('');note(tr('已切回网页原生模型','Switched to the native model'));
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
    const here=path(),route=chatRoute(here),temp=once;
    clearOnce();
    function forward(raw){
      let body;
      try{body=JSON.parse(raw)}catch{}
      const sameChat=route.cid?body?.conversation_id===route.cid:!body?.conversation_id;
      const sameProject=!route.project||!body?.gizmo_id||body.gizmo_id===route.project;
      const variant=body?.action==='variant';
      const kind=variant || body?.action==='next' && Array.isArray(body.messages) && body.messages.some(m=>m?.author?.role==='user');
      if(!sameChat || !sameProject || !kind || here!==path() || typeof body?.model!=='string'){
        note(tr('未匹配，使用网页原请求','No match. Using the original request.'));return pass();
      }
      const value=variant && temp && temp.path===here && Date.now()<=temp.until ? temp.value : mode;
      if(!value)return pass();
      const [,model,effort]=modes[value];
      body.model=model;
      if(effort)body.thinking_effort=effort;else delete body.thinking_effort;
      return original.call(this,input,{...init,body:JSON.stringify(body)}).then(r=>{
        if(!r.ok)note('Chat '+modeLabel(value)+tr(' 请求返回 ',' returned HTTP ')+r.status+tr('，未自动重发','. No automatic retry.'));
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
    const label=allowed()&&mode?'Chat '+modeLabel(mode)+' ▾':'';
    for(const el of document.querySelectorAll('button[aria-label="选择 ChatGPT 模型"],button[aria-label="選擇 ChatGPT 模型"],button[aria-label="Choose ChatGPT model" i],button[aria-label="Select ChatGPT model" i],button[aria-label="Model selector" i],button[data-sol-label]')){
      if(label){if(el.dataset.solLabel!==label)el.dataset.solLabel=label}
      else delete el.dataset.solLabel;
    }
    for(const b of document.querySelectorAll('[data-sol-choice]'))b.setAttribute('aria-pressed',String(b.dataset.solChoice===mode));
  }
  function languageRow(){
    const row=document.createElement('div');
    row.className='sol-language';
    row.setAttribute('role','group');
    row.style.cssText='display:flex;gap:2px;align-items:center;border-top:1px solid #8883;margin-top:4px;padding:6px 2px 1px;font:12px system-ui';
    const label=document.createElement('span');
    label.style.cssText='margin:0 auto 0 6px;color:var(--app-color-text-secondary,inherit)';
    row.append(label);
    for(const value of ['auto','zh','en']){
      const b=document.createElement('button');
      b.type='button';b.dataset.solLanguage=value;
      b.style.cssText='padding:5px 7px;font:inherit;color:inherit;border:0;border-radius:7px;cursor:pointer;white-space:nowrap';
      b.onpointerdown=e=>e.stopPropagation();
      b.onclick=e=>{
        e.preventDefault();e.stopPropagation();
        if(!e.isTrusted||!allowed()||!b.isConnected)return;
        if(!setLanguage(value))note(tr('无法保存，语言选择只在本页生效','Language setting applies only to this page. Storage is unavailable.'));
      };
      row.append(b);
    }
    return row;
  }
  function localize(group){
    const picker=group.hasAttribute('data-sol-picker');
    group.lang=lang;
    for(const b of group.querySelectorAll('[data-sol-mode]')){
      const value=b.dataset.solMode;
      b.textContent=value?(picker?'Chat ':tr('重试 · Chat ','Retry · Chat '))+modeLabel(value)
        :tr('使用网页原生模型','Use native model');
      b.title=value?modes[value][1]+(picker?tr(' · 持续生效',' · Until changed'):tr(' · 仅本次',' · This retry only'))
        :tr('取消保持','Restore the website’s model selection');
    }
    const row=group.querySelector('.sol-language');
    if(!row)return;
    row.firstElementChild.textContent=tr('语言','Language');
    row.setAttribute('aria-label',tr('脚本语言','Script language'));
    for(const b of row.querySelectorAll('[data-sol-language]')){
      const value=b.dataset.solLanguage;
      const auto=value==='auto';
      b.lang=auto?lang:value;
      b.textContent=auto?tr('自动','Auto'):value==='zh'?'中文':'English';
      b.title=auto?tr('优先跟随 ChatGPT，其次使用浏览器语言','Follow ChatGPT, then the browser language'):b.textContent;
      b.setAttribute('aria-pressed',String(choice===value));
      b.style.background=choice===value?'#12856822':'transparent';
      b.style.fontWeight=choice===value?'600':'400';
    }
  }
  changes.add(()=>{
    toast?.remove();
    for(const group of document.querySelectorAll('[data-sol-retry]'))localize(group);
    render();
  });
  function scan(){
    render();
    if(!allowed()){
      for(const group of document.querySelectorAll('[data-sol-retry]'))group.remove();
      return;
    }
    for(const menu of document.querySelectorAll('[role=menu]')){
      if(menu.querySelector('[data-sol-retry]') || menu.dataset.state==='closed')continue;
      const items=[...menu.querySelectorAll('[role=menuitem]')];
      const picker=menu.querySelector('[role=slider]') && /Sol|Astra|Luna|Terra/.test(menu.textContent);
      const retry=items.find(i=>/^(重试|重試|重新生成|Retry|Try again|Regenerate|Regenerate response)$/i.test(i.textContent.trim()));
      if(!picker && (!retry || retry.matches('[aria-disabled=true],[aria-haspopup=menu],[disabled]') ||
        !items.some(i=>/创建分支|建立分支|Branch in (?:a )?new chat/i.test(i.textContent))))continue;
      const group=document.createElement('div');
      group.dataset.solRetry='1';
      if(picker)group.dataset.solPicker='1';
      group.style.cssText='padding:4px;border-top:1px solid #8884;position:relative;z-index:2';
      for(const value of (picker?[...Object.keys(modes),'']:Object.keys(modes))){
        const b=document.createElement('button');
        b.type='button';
        b.dataset.solMode=value;
        if(picker){b.dataset.solChoice=value;b.setAttribute('aria-pressed',String(value===mode))}
        b.style.cssText='display:block;width:100%;padding:7px 10px;color:inherit;background:transparent;text-align:left;border:0;border-radius:10px;cursor:pointer;font:14px system-ui';
        b.onclick=e=>{
          e.preventDefault();e.stopPropagation();
          if(e.isTrusted && allowed() && b.isConnected)select(value,picker?null:retry);
        };
        group.append(b);
      }
      if(picker)group.append(languageRow());
      localize(group);
      if(picker)menu.append(group);else retry.after(group);
    }
  }
  let queued=false;
  function queueScan(){
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;scan()})}
  }
  onNavigation(queueScan);
  new MutationObserver(queueScan).observe(document,{subtree:true,childList:true});
  scan();
})();
})();
