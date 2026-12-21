export async function wallpaper(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15000000
  )
    throw Error();
  const image = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  for (
    let scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    scale > 0.015;
    scale *= 0.78
  ) {
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.82);
    if (result.length < 819200) {
      image.close();
      return result;
    }
  }
  image.close();
  throw Error();
}
export async function extractPalette(url:string){
 const photo=new Image();photo.src=url;await photo.decode()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=48
 const ctx=canvas.getContext('2d')!;ctx.drawImage(photo,0,0,48,48)
 const bytes=ctx.getImageData(0,0,48,48).data
 const pixels=Array.from({length:2304},(_,i)=>Array.from(bytes.slice(4*i,4*i+3)))
 let centers=[pixels[0],pixels[1152],pixels.at(-1)!]
 for(let n=0;n<10;n++){
 const groups:number[][][]=centers.map(()=>[])
 for(const px of pixels){
 const distances=centers.map(c=>c.reduce((s,v,i)=>s+(px[i]-v)**2,0))
 groups[distances.indexOf(Math.min(...distances))].push(px)
 }
 centers=centers.map((c,i)=>groups[i].length?c.map((_,k)=>groups[i].reduce((sum,p)=>sum+p[k],0)/groups[i].length):c)
 }
 return centers.map(c=>'#'+c.map(n=>Math.round(n).toString(16).padStart(2,'0')).join(''))
}
