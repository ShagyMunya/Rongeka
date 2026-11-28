const logo='data:image/webp;base64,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';
export const brandMark='<svg class="rongeka-mark" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M9 4h15c8 0 13 5 13 12 0 5-3 9-8 11l7 7a4 4 0 0 1-6 6L17 27h-5v9a4 4 0 0 1-8 0V18h20a3 3 0 0 0 0-6H9a4 4 0 0 1 0-8Z"/></svg>';
// Remove the white matte without modifying the original ShagyTech asset.
export function removeWhiteMatte(pixels){
 for(let i=0;i<pixels.length;i+=4){
  const darkest=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
  const alpha=Math.max(0,Math.min(1,(242-darkest)/52));
  if(alpha===0){pixels[i+3]=0;continue}
  if(alpha<1){
   for(let channel=0;channel<3;channel++)pixels[i+channel]=Math.max(0,Math.min(255,Math.round((pixels[i+channel]-255*(1-alpha))/alpha)));
   pixels[i+3]=Math.round(pixels[i+3]*alpha);
  }
 }
 return pixels;
}
let transparentLogo;
function getTransparentLogo(){
 if(!transparentLogo)transparentLogo=new Promise((resolve,reject)=>{
  const source=new Image();
  source.onload=()=>{try{
   const canvas=document.createElement('canvas');canvas.width=source.naturalWidth;canvas.height=source.naturalHeight;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
   const data=ctx.getImageData(0,0,canvas.width,canvas.height);removeWhiteMatte(data.data);ctx.putImageData(data,0,0);
   resolve(canvas.toDataURL('image/png'));
  }catch(error){reject(error)}};
  source.onerror=()=>reject(new Error('ShagyTech logo could not be loaded'));source.src=logo;
 });
 return transparentLogo;
}
export function poweredBy(){const el=document.createElement('div');el.className='powered-by';const label=document.createElement('span');label.textContent='Powered by';const img=document.createElement('img');getTransparentLogo().then(src=>{img.src=src}).catch(()=>{img.replaceWith(document.createTextNode('ShagyTech — Genuine Solutions'))});img.alt='ShagyTech — Genuine Solutions';img.width=190;img.height=71;el.append(label,img);return el}
export function showStartup(){const splash=document.createElement('div');splash.className='brand-splash';splash.setAttribute('role','status');splash.innerHTML='<div class="splash-brand">'+brandMark+'<b>Rongeka</b><span>Get organized. Get ahead.</span></div>';splash.append(poweredBy());document.body.append(splash);const dismiss=()=>{splash.classList.add('splash-out');setTimeout(()=>splash.remove(),240)};splash.addEventListener('click',dismiss,{once:true});setTimeout(dismiss,1100)}
