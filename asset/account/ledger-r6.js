/* R6 provider preference is authoritative on the server, not localStorage. */
(() => {
  'use strict';
  let state = null, busy = false, saving = false, pending = false, last = 0, lastBid = '', lastError = '';
  const $ = id => document.getElementById(id);
  const buttons = () => [...document.querySelectorAll('[data-wa-provider]')];
  function draw(message) {
    const env = getEnv(), badge = $('rsR6EnvBadge');
    if (badge) {badge.textContent = env.toUpperCase(); badge.dataset.env = env;}
    if ($('rsR6WaEnv')) $('rsR6WaEnv').textContent = 'WA · ' + env.toUpperCase();
    const configured = !!state?.configured?.[state?.active];
    if ($('waText')) {$('waText').textContent = message || (state && !state.configured?.connect ? 'Connect setup · details' : configured ? 'Configured · not verified' : 'Setup required'); $('waText').style.color = configured ? '#99f6e4' : '#fcd34d';}
    if ($('waDot')) {$('waDot').style.background = configured ? '#2dd4bf' : '#f59e0b'; $('waDot').classList.remove('wa-connected-pulse','animate-pulse');}
    for (const b of buttons()) { const p = b.dataset.waProvider; b.setAttribute('aria-pressed',String(state?.active === p)); b.disabled = busy || saving || !state?.canChange || !state?.configured?.[p]; b.title = !state?.configured?.[p] ? (state?.diagnostics?.[p]?.message || 'Configure this provider in WhatsApp_Config') : !state?.canChange ? 'Owner or all-business administrator required' : 'Save provider for this environment'; }
    if ($('rsR6WaRefresh')) $('rsR6WaRefresh').disabled = busy || saving;
  }
  async function refresh(force = false) {
    const bid = String(currentBusiness || '');
    if (!bid) {state=null;lastError='Select a business first.';draw('Select business');return null;}
    if (busy || saving) { if (force || bid !== lastBid) pending=true; return null; }
    if (!force && bid === lastBid && state && Date.now()-last<60000) return !!state.configured[state.active];
    busy=true; draw('Checking configuration…');
    let message='';
    try {const res=await apiPost({action:'waProviderGet',bid}); if(String(currentBusiness||'')!==bid){pending=true;return null;} if(!res?.success){state=null;lastError=res?.code==='AUTH_REQUIRED'?'Your session has expired. Sign in again.':res?.code==='WA_CONFIGURATION'?String(res.error||res.message||'Check provider configuration.'): 'Unable to read configuration. Check selected business, permissions and backend deployment.';message=res?.code==='AUTH_REQUIRED'?'Sign in again':'Setup required';return null;} lastError='';state=res;last=Date.now();lastBid=bid;return !!state.configured[state.active];}
    catch(e){state=null;lastError='Configuration check unavailable. Check network and Apps Script deployment.';message='Check unavailable';return null;}
    finally{busy=false;draw(message);if(pending&&!saving){pending=false;void refresh(true);}}
  }
  window.ledgerRefreshWA=refresh;
  async function change(provider){
    if(busy||saving||!state?.canChange||!state.configured?.[provider]||provider===state.active)return;
    const bid=String(currentBusiness||''),expected=state.active,env=getEnv();
    if(!await customConfirm('Change WhatsApp provider to '+(provider==='connect'?'RanSan Connect':'Legacy')+' for '+env.toUpperCase()+'? New notifications (including scheduled reminders) will use this provider.'))return;
    if(bid!==String(currentBusiness||'')||env!==getEnv())return;
    saving=true;draw('Saving provider…');
    let msg='';try{const res=await apiPost({action:'waProviderSet',bid,provider,expected});if(!res?.success)throw new Error(res?.error||res?.message||'Provider not saved');state=res;lastError='';last=Date.now();lastBid=bid;showToast('WhatsApp provider saved for '+env.toUpperCase(),'success');}
    catch(e){state=null;lastError=String(e.message||'Provider not saved');msg='Refresh to verify';showToast(e.message,'error');pending=true;}
    finally{saving=false;draw(msg);if(pending){pending=false;void refresh(true);}}
  }
  function details(){
    let d=$('rsR65WaDetails');
    if(!d){
      d=document.createElement('dialog');d.id='rsR65WaDetails';d.setAttribute('aria-labelledby','rsR65WaTitle');
      const heading=document.createElement('h2');heading.id='rsR65WaTitle';heading.textContent='WhatsApp configuration';d.append(heading);
      const content=document.createElement('div');content.id='rsR65WaDetailsContent';d.append(content);
      const actions=document.createElement('div');actions.className='rs-r65-wa-actions';
      const recheck=document.createElement('button');recheck.type='button';recheck.textContent='Recheck';recheck.addEventListener('click',async()=>{recheck.disabled=true;try{await refresh(true);renderDetails();}finally{recheck.disabled=false;}});
      const close=document.createElement('button');close.type='button';close.textContent='Close';close.addEventListener('click',()=>d.close());const probe=document.createElement('button');probe.type='button';probe.textContent='Check Connect API';probe.addEventListener('click',async()=>{probe.disabled=true;try{const r=await apiPost({action:'waConnectProbe',bid:String(currentBusiness||'')});renderDetails();const el=$('rsR65WaDetailsContent');const b=document.createElement('section');b.className='rs-r65-wa-detail '+(r?.success?'ready':'warning');const h=document.createElement('strong');h.textContent='Remote API status';const p=document.createElement('p');p.textContent=r?.message||r?.error||'Status check failed.';b.append(h,p);el.append(b);}catch(e){showToast('Connect API status unavailable','error');}finally{probe.disabled=false;}});actions.append(recheck,probe,close);d.append(actions);document.body.append(d);
    }
    renderDetails();if(!d.open)d.showModal();
  }
  function renderDetails(){
    const el=$('rsR65WaDetailsContent');if(!el)return;el.replaceChildren();
    const add=(title,message,kind)=>{const block=document.createElement('section');block.className='rs-r65-wa-detail '+(kind||'');const h=document.createElement('strong');h.textContent=title;const p=document.createElement('p');p.textContent=message;block.append(h,p);el.append(block);};
    add('Environment: '+getEnv().toUpperCase(),state?'Active provider: '+(state.active==='connect'?'RanSan Connect':'Legacy'):'Provider status not available.');
    if(!state){add('Configuration check',lastError||'Select a business and recheck.','warning');return;}
    add('Selection permission',state.permissionMessage||(state.canChange?'Provider selection allowed.':'Owner or all-business administrator required.'),state.canChange?'ready':'warning');
    for(const provider of ['legacy','connect']){const item=state.diagnostics?.[provider];const ready=!!state.configured?.[provider];const transport=item?.transport==='hosted-live'?' Transport: hosted-live; requested server environment: '+item.requestedEnvironment+'.':item?.transport==='isolated-test'&&state.environment==='test'?' Transport: isolated-test.':'';add((provider==='connect'?'RanSan Connect':'Legacy')+' — '+(ready?'Configured':'Setup required'),(item?.message||(ready?'Configuration valid; connection not verified.':'Update the Apps Script to R6.5 for the exact configuration reason.'))+transport,ready?'ready':'warning');}
    add('Connection verification','This check reads configuration only. It does not send messages, validate API keys remotely, or confirm a WhatsApp session is connected.');
  }
  function init(){ $('waText')?.addEventListener('click',details);for(const b of buttons()) b.addEventListener('click',()=>change(b.dataset.waProvider));$('rsR6WaRefresh')?.addEventListener('click',()=>refresh(true));const menu=$('rsR6UserMenu');document.addEventListener('click',e=>{if(menu?.open&&!menu.contains(e.target))menu.open=false;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.open){menu.open=false;menu.querySelector('summary')?.focus();}});draw('Select business');}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
