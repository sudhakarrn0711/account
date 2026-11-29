/* R6.9.5 — standalone accessible confirmation and informational dialogs. */
(()=>{
 let active=null;
 function open(message,options={}){
  if(active)return Promise.resolve(false);
  return new Promise(resolve=>{
   const d=document.createElement('dialog');d.className='rs695-dialog';d.setAttribute('aria-labelledby','rs695-dialog-title');d.setAttribute('aria-describedby','rs695-dialog-message');
   const f=document.createElement('form');f.method='dialog';
   const h=document.createElement('header');const icon=document.createElement('span');icon.className='rs695-dialog-icon';icon.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 7v5c0 5 5 8 9 10 4-2 9-5 9-10V7Z"/><path d="M12 8v4m0 4h.01"/></svg>';
   const title=document.createElement('h2');title.id='rs695-dialog-title';title.textContent=options.title||(options.info?'Notice':'Confirm action');h.append(icon,title);
   const text=document.createElement('p');text.id='rs695-dialog-message';text.textContent=String(message??'');
   const footer=document.createElement('footer');const cancel=document.createElement('button');cancel.type='button';cancel.className='rs695-cancel';cancel.textContent='Cancel';cancel.onclick=()=>d.close('cancel');
   const ok=document.createElement('button');ok.type='submit';ok.className='rs695-ok';ok.textContent=options.info?'OK':(options.confirmLabel||'Confirm');
   if(!options.info)footer.append(cancel);footer.append(ok);f.append(h,text,footer);d.append(f);document.body.append(d);active=d;
   f.addEventListener('submit',e=>{e.preventDefault();d.close('ok');});
   d.addEventListener('cancel',e=>{e.preventDefault();d.close('cancel');});
   d.addEventListener('close',()=>{const yes=d.returnValue==='ok';active=null;d.remove();resolve(yes);},{once:true});
   try{d.showModal();(options.info?ok:cancel).focus();}catch(e){active=null;d.remove();resolve(false);}
  });
 }
 window.ledgerConfirm=(message,options)=>open(message,options);
 window.ledgerNotice=(message,title)=>open(message,{info:true,title});
})();
