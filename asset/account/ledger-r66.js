/* R6.6 customer permission evidence editor. No automatic consent or message sends. */
(() => {
  'use strict';
  let dialog, context = null, busy = false;
  const el = id => document.getElementById(id);
  function build() {
    dialog = document.createElement('dialog');
    dialog.id = 'rsR66Consent';
    dialog.setAttribute('aria-labelledby','rsR66ConsentTitle');
    dialog.innerHTML = `<form id="rsR66ConsentForm">
      <header><div><small>WHATSAPP PERMISSION</small><h2 id="rsR66ConsentTitle">Customer consent</h2></div><button type="button" id="rsR66ConsentClose" aria-label="Close">×</button></header>
      <div class="rs-r66-consent-body">
        <p id="rsR66ConsentCustomer" class="rs-r66-consent-card"></p>
        <p id="rsR66ConsentStatus" role="status" aria-live="polite" class="rs-r66-consent-card"></p>
        <p class="rs-r66-consent-help">Record permission only if this customer actually agreed to receive WhatsApp ledger updates. This saves evidence in Account Ledger, not in Connect Contacts. No message is sent by this form.</p>
        <fieldset id="rsR66ConsentFields" disabled>
          <label for="rsR66ConsentAt">Actual permission date and time (your local time)</label><input id="rsR66ConsentAt" type="datetime-local" required>
          <label for="rsR66ConsentSource">How was permission obtained?</label><textarea id="rsR66ConsentSource" rows="3" maxlength="200" placeholder="Describe the actual permission, not a sample or assumption" required></textarea>
          <label class="rs-r66-consent-check"><input type="checkbox" id="rsR66ConsentConfirm" required><span>I confirm the customer actually gave permission for this phone number to receive WhatsApp ledger notifications.</span></label>
        </fieldset>
        <div class="rs-r66-consent-help">For the standard Connect API, record the customer's permission in Connect → Contacts using the correct instance. Direct fallback is available only when enabled and supported by your Connect server.</div>
        <button type="button" id="rsR66ConsentWithdraw" class="rs-r66-withdraw" disabled>Record customer opt-out</button>
      </div>
      <footer><button type="button" id="rsR66ConsentCancel">Cancel</button><button type="submit" id="rsR66ConsentSave" disabled>Save permission</button></footer>
    </form>`;
    document.body.append(dialog);
    const close = () => {if(!busy)dialog.close();};
    el('rsR66ConsentClose').addEventListener('click',close);
    el('rsR66ConsentCancel').addEventListener('click',close);
    dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    el('rsR66ConsentForm').addEventListener('submit',async e=>{e.preventDefault();await save('grant');});
    el('rsR66ConsentWithdraw').addEventListener('click',async()=>{
      if(!context||busy)return;
      if(!await window.ledgerConfirm('Confirm only if this customer actually withdrew WhatsApp permission. This blocks ledger notifications through both providers. Also record the withdrawal in Connect Contacts.'))return;
      await save('withdraw');
    });
  }
  function controls(enabled, optedOut=false) {
    el('rsR66ConsentFields').disabled=!enabled||optedOut;
    el('rsR66ConsentSave').disabled=!enabled||optedOut;
    el('rsR66ConsentWithdraw').disabled=!enabled||optedOut;
    el('rsR66ConsentClose').disabled=busy;
    el('rsR66ConsentCancel').disabled=busy;
  }
  function status(message,kind='') {const node=el('rsR66ConsentStatus');node.textContent=message;node.dataset.kind=kind;}
  function localTime(stamp) {const d=new Date(stamp);if(!Number.isFinite(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  function isCurrent(c) {return c===context&&c.env===getEnv()&&c.bid===String(currentBusiness||'')&&c.customerId===String(selectedCustomer||'');}
  async function open() {
    if(busy)return;
    if(typeof hasAccess==='function'&&!hasAccess('customers.edit')){showToast('Customer edit permission required.','error');return;}
    if(!dialog)build();
    const c={env:getEnv(),bid:String(currentBusiness||''),customerId:String(selectedCustomer||'')};
    if(!c.bid||!c.customerId){showToast('Select a customer first.','error');return;}
    context=c;busy=true;controls(false);el('rsR66ConsentCustomer').textContent='Loading selected customer…';status('Reading saved permission…');el('rsR66ConsentAt').value='';el('rsR66ConsentSource').value='';el('rsR66ConsentConfirm').checked=false;
    if(!dialog.open)dialog.showModal();
    try {const r=await apiPost({action:'waConsentGet',bid:c.bid,customerId:c.customerId});
      if(!isCurrent(c))throw new Error('Selected customer or environment changed. Close and reopen.');
      if(!r?.success)throw new Error(r?.error||r?.message||'Cannot load permission.');
      c.phone=r.phone;c.optedOut=!!r.optedOut;c.loaded=true;
      el('rsR66ConsentCustomer').textContent=(r.name||'Customer')+' · +'+r.phone+' · '+c.env.toUpperCase();
      if(r.consentAt)el('rsR66ConsentAt').value=localTime(r.consentAt);
      el('rsR66ConsentSource').value=r.consentSource||'';
      status(c.optedOut?'Opted out — notifications blocked. Do not send.':r.ready?'Local permission evidence recorded. Connect contact status is not verified.':'No valid local consent evidence recorded.',c.optedOut?'error':r.ready?'ready':'warning');
    }catch(e){status(e.message||'Unable to load permission.','error');}
    finally{busy=false;controls(!!c.loaded,!!c.optedOut);}
  }
  async function save(mode) {
    const c=context;if(!c?.loaded||busy||c.optedOut||!isCurrent(c)){status('Reopen the form for the current customer.','error');return;}
    const data={action:'waConsentSave',bid:c.bid,customerId:c.customerId,phone:c.phone,mode,confirmed:mode==='withdraw'||el('rsR66ConsentConfirm').checked};
    if(mode==='grant'){
      const date=new Date(el('rsR66ConsentAt').value);data.consentSource=el('rsR66ConsentSource').value.trim();
      if(!data.confirmed||!Number.isFinite(date.getTime())||!data.consentSource){status('Enter the actual permission date, source and confirmation.','error');return;}
      data.consentAt=date.toISOString();
    }
    busy=true;controls(false);status('Saving permission…');
    try {const r=await apiPost(data);if(!r?.success)throw new Error(r?.error||r?.message||'Permission could not be saved.');
      if(mode==='withdraw')c.optedOut=true;
      status(r.message||'Saved. No message sent.',mode==='withdraw'?'error':'ready');
      el('rsR66ConsentConfirm').checked=false;showToast(r.message||'Permission saved','success');
    }catch(e){status(e.message||'Unable to save permission.','error');}
    finally{busy=false;controls(true,c.optedOut);}
  }
  window.ledgerOpenConsent=open;
})();
