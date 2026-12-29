
/* Product colour study and multi-piece bundle. Uses the existing product/cart API. */
(()=>{
 const section=document.getElementById('lookbook');
 if(!section||!Array.isArray(products))return;
 const byId=id=>products.find(product=>product.id===Number(id));
 const tones={101:{key:'grey',hex:'#aeb4b9',short:'HEATHER GREY'},102:{key:'blue',hex:'#2459d6',short:'ROYAL BLUE'},103:{key:'rose',hex:'#b58a9b',short:'MAUVE ROSE'},104:{key:'green',hex:'#315a43',short:'FOREST GREEN'}};
 const editions={
  core:{ids:[101,102,103,104],label:'THE CORE / 04 COLORS',description:'الأربع ألوان الأساسية من مجموعة الجبلاوي.'},
  cool:{ids:[101,102],label:'COOL TONES / 02 COLORS',description:'درجات هادئة بين الرمادي والأزرق الملكي.'},
  earth:{ids:[103,104],label:'EARTH TONES / 02 COLORS',description:'درجات مستوحاة من ألوان الطبيعة والهدوء.'}
 };
 let activeEdition='core',activeProduct=byId(101),activeSide='front',activeSize='M';
 const productsHost=document.getElementById('lookbookProducts');
 const image=document.getElementById('lookbookImage');
 const stage=document.getElementById('lookbookStage');
 const editionButtons=[...document.querySelectorAll('[data-edition]')];
 const sideButtons={front:document.getElementById('lookbookFront'),back:document.getElementById('lookbookBack')};
 const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const renderProductTabs=()=>{
  const current=editions[activeEdition];
  productsHost.innerHTML=current.ids.map((id,index)=>{
   const product=byId(id),tone=tones[id];
   return '<button class="lookbook-product-tab '+(product.id===activeProduct.id?'is-active':'')+'" type="button" data-look-product="'+product.id+'" aria-pressed="'+(product.id===activeProduct.id)+'" style="--swatch:'+tone.hex+'"><span class="lookbook-product-tab__swatch" aria-hidden="true"></span><span class="lookbook-product-tab__copy"><b>'+esc(product.name)+'</b><small>0'+(index+1)+' / '+tone.short+'</small></span></button>';
  }).join('');
 };
 const setSide=side=>{
  activeSide=side;
  const src=side==='back'?(activeProduct.backImage||activeProduct.image):activeProduct.image;
  stage.classList.add('is-changing');
  image.src=src;
  image.alt=activeProduct.name+' — '+(side==='front'?'الواجهة الأمامية':'الواجهة الخلفية');
  sideButtons.front.classList.toggle('is-active',side==='front');
  sideButtons.back.classList.toggle('is-active',side==='back');
  sideButtons.front.setAttribute('aria-pressed',String(side==='front'));
  sideButtons.back.setAttribute('aria-pressed',String(side==='back'));
  image.onload=()=>stage.classList.remove('is-changing');
  image.onerror=()=>{stage.classList.remove('is-changing');image.alt='صورة المنتج غير متاحة حالياً'};
 };
 const updateProduct=()=>{
  const tone=tones[activeProduct.id];
  stage.dataset.tone=tone.key;
  document.getElementById('lookbookCode').textContent='PRODUCT / '+activeProduct.id;
  document.getElementById('lookbookIndex').textContent=String(editions[activeEdition].ids.indexOf(activeProduct.id)+1).padStart(2,'0')+' / '+String(editions[activeEdition].ids.length).padStart(2,'0');
  document.getElementById('lookbookName').textContent=activeProduct.name;
  document.getElementById('lookbookDescription').textContent=activeProduct.desc;
  document.getElementById('lookbookAvailability').textContent='قيد التأكيد';
  document.getElementById('lookbookCount').textContent=editions[activeEdition].label;
  setSide(activeSide);
  renderProductTabs();
 };
 const chooseProduct=id=>{
  const product=byId(id);
  if(!product||!editions[activeEdition].ids.includes(product.id))return;
  activeProduct=product;activeSide='front';updateProduct();
 };
 const chooseEdition=key=>{
  if(!editions[key])return;
  activeEdition=key;
  editionButtons.forEach(button=>{
   const active=button.dataset.edition===key;
   button.classList.toggle('is-active',active);
   button.setAttribute('aria-selected',String(active));
  });
  if(!editions[key].ids.includes(activeProduct.id))activeProduct=byId(editions[key].ids[0]);
  activeSide='front';updateProduct();
 };
 editionButtons.forEach(button=>button.addEventListener('click',()=>chooseEdition(button.dataset.edition)));
 productsHost.addEventListener('click',event=>{
  const button=event.target.closest('[data-look-product]');
  if(button)chooseProduct(button.dataset.lookProduct);
 });
 sideButtons.front.addEventListener('click',()=>setSide('front'));
 sideButtons.back.addEventListener('click',()=>setSide('back'));
 section.querySelectorAll('[data-look-size]').forEach(button=>button.addEventListener('click',()=>{
  activeSize=button.dataset.lookSize;
  section.querySelectorAll('[data-look-size]').forEach(item=>{
   const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));
  });
 }));
 document.getElementById('lookbookAdd').addEventListener('click',()=>{
  addToCart(activeProduct.id,activeSize);openCart();
 });
 chooseEdition('core');

 const bundle=document.getElementById('bundleDrawer');
 const bundleGrid=document.getElementById('bundleGrid');
 const bundleAdd=document.getElementById('bundleAdd');
 const bundleCount=document.getElementById('bundleCount');
 const bundleTotal=document.getElementById('bundleTotal');
 const selection=new Map();
 let restoreFocus=null;
 const renderBundle=()=>{
  bundleGrid.innerHTML=products.map(product=>{
   const tone=tones[product.id];
   return '<article class="bundle-card" data-bundle-id="'+product.id+'"><label class="bundle-card__pick"><input class="bundle-choice" type="checkbox" value="'+product.id+'"><span class="bundle-card__swatch" style="--swatch:'+tone.hex+'" aria-hidden="true"></span><span class="bundle-card__name"><b>'+esc(product.name)+'</b><small>'+tone.short+'</small></span></label><select class="bundle-size" aria-label="مقاس '+esc(product.name)+'"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select></article>';
  }).join('');
 };
 const updateBundleSummary=()=>{
  const chosen=[...selection.entries()];
  bundleCount.textContent=String(chosen.length);
  bundleAdd.disabled=chosen.length===0;
  if(!chosen.length){bundleTotal.textContent='اختار قطعة أو أكتر';return}
  const allPriced=chosen.every(([id])=>Number(byId(id).price)>0);
  if(!allPriced){bundleTotal.textContent='الإجمالي بعد اعتماد الأسعار';return}
  const total=chosen.reduce((sum,[id])=>sum+Number(byId(id).price),0);
  bundleTotal.textContent=money(total);
 };
 const openBundle=()=>{
  restoreFocus=document.activeElement;
  bundle.classList.add('open');bundle.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  document.getElementById('bundleClose').focus();
 };
 const closeBundle=()=>{
  bundle.classList.remove('open');bundle.setAttribute('aria-hidden','true');
  if(!document.getElementById('drawer').classList.contains('open')&&!document.getElementById('quickView').classList.contains('open'))document.body.classList.remove('modal-open');
  if(restoreFocus&&restoreFocus.isConnected)restoreFocus.focus();
 };
 renderBundle();updateBundleSummary();
 document.getElementById('bundleOpen').addEventListener('click',openBundle);
 document.getElementById('bundleOpenSecondary').addEventListener('click',openBundle);
 document.getElementById('bundleClose').addEventListener('click',closeBundle);
 bundle.addEventListener('click',event=>{if(event.target===bundle)closeBundle()});
 bundleGrid.addEventListener('change',event=>{
  const card=event.target.closest('[data-bundle-id]');
  if(!card)return;
  const id=Number(card.dataset.bundleId);
  if(event.target.matches('.bundle-choice')){
   if(event.target.checked)selection.set(id,card.querySelector('.bundle-size').value);
   else selection.delete(id);
  }else if(event.target.matches('.bundle-size')&&selection.has(id)){
   selection.set(id,event.target.value);
  }
  card.classList.toggle('is-selected',selection.has(id));
  updateBundleSummary();
 });
 bundleAdd.addEventListener('click',()=>{
  if(!selection.size)return;
  selection.forEach((size,id)=>{
   cart[id]=(cart[id]||0)+1;
   cartSizes[id]=size;
  });
  save('elgablawy-cart',cart);save('elgablawy-cart-sizes',cartSizes);
  renderCart();closeBundle();openCart();
  selection.clear();
  renderBundle();updateBundleSummary();
  toast('المجموعة اتضافت للسلة ✓');
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&bundle.classList.contains('open'))closeBundle()});
})();
