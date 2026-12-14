'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.BunnyBlogMedia=api;root.createBlogImageEditor=api.createEditor;}})(typeof window==='object'?window:globalThis,()=>{
  const types=new Set(['image/jpeg','image/png','image/webp']);
  function safeCover(value){return globalThis.MaroheBlogContent?.externalImage(value) || typeof value==='string'&&value.length<=900000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);}
  function validate(file){if(!file||!types.has(file.type))throw new Error('Elige una foto JPG, PNG o WebP.');if(file.size>8*1024*1024)throw new Error('La foto debe pesar como máximo 8 MB.');if(!file.size)throw new Error('La foto está vacía.');}
  async function prepare(file){
    validate(file);
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('No se pudo leer la foto.'));reader.readAsDataURL(file);});
    const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo abrir la imagen.'));img.src=data;});
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>40000000)throw new Error('La imagen es demasiado grande. Prueba una versión más pequeña.');
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    if(!context)throw new Error('No se pudo preparar la foto en este navegador.');
    let max=1280,result='';
    for(let attempt=0;attempt<4;attempt++){
      const scale=Math.min(1,max/image.naturalWidth,max/image.naturalHeight);
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      context.fillStyle='#FFFAF3';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
      result=canvas.toDataURL('image/jpeg',.78-attempt*.08);
      if(result.length<=600000&&safeCover(result))return result;
      max=Math.round(max*.8);
    }
    throw new Error('La foto sigue ocupando mucho espacio. Elige una más pequeña.');
  }
  function createEditor({canEdit=()=>false,onBusy=()=>{}}={}){
    const body=document.getElementById('blog-post-body'),input=document.getElementById('blog-body-upload'),list=document.getElementById('blog-body-images'),preview=document.getElementById('blog-body-preview'),status=document.getElementById('blog-body-image-status');
    let images=[],busy=false;
    const setBusy=value=>{busy=value;onBusy(value);};
    const message=value=>{if(status)status.textContent=value;};
    const marker=id=>`[[imagen:${id}]]`;
    const updatePreview=()=>{if(preview)preview.innerHTML=globalThis.MaroheBlogContent?.render(body?.value||'',images)||'';};
    function render(){
      if(list){list.replaceChildren();images.forEach(image=>{const row=document.createElement('div'),alt=document.createElement('input'),remove=document.createElement('button');row.className='blog-body-image-item';alt.type='text';alt.maxLength=160;alt.placeholder='Describe esta imagen (opcional)';alt.value=image.alt||'';alt.addEventListener('input',()=>{image.alt=alt.value;updatePreview();});remove.type='button';remove.textContent='Quitar imagen';remove.addEventListener('click',()=>{images=images.filter(item=>item.id!==image.id);if(body)body.value=body.value.split(marker(image.id)).join('');render();});row.append(alt,remove);list.append(row);});}
      message(images.length?`${images.length} de 4 imágenes dentro del artículo.`:'Hasta 4 imágenes por artículo. JPG, PNG o WebP · máximo 8 MB cada una.');updatePreview();
    }
    function insert(id){if(!body)return;const at=Number.isInteger(body.selectionStart)?body.selectionStart:body.value.length,token=`\n\n${marker(id)}\n\n`;body.value=body.value.slice(0,at)+token+body.value.slice(at);body.selectionStart=body.selectionEnd=at+token.length;body.dispatchEvent(new Event('input'));}
    async function upload(){
      const file=input?.files?.[0];if(!file||!canEdit())return;if(images.length>=4){message('Puedes incluir hasta 4 imágenes por artículo.');input.value='';return;}
      setBusy(true);message('Preparando imagen…');
      try{const src=await prepare(file),id=`imagen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;images.push({id,src,alt:''});insert(id);render();}
      catch(error){message(error?.message||'No se pudo preparar la imagen.');}
      finally{if(input)input.value='';setBusy(false);}
    }
    input?.addEventListener('change',upload);body?.addEventListener('input',updatePreview);
    return {load(value=[]){images=Array.isArray(value)?value.filter(item=>item&&item.id&&item.src).map(item=>({id:item.id,src:item.src,alt:item.alt||''})):[];render();},getImages(){return images.map(item=>({...item}));},isBusy(){return busy;}};
  }
  return {safeCover,validate,prepare,createEditor};
});
