// A wide slide gets a phone-reading area three times as high. Already-portrait
// documents retain their existing aspect ratio rather than becoming excessively tall.
export function mobileRatio(size){
 const w=Number(size?.width)||1920,h=Number(size?.height)||1080;
 return w+"/"+(w>h?h*3:h);
}
export function mobileHeightFactor(size){const [w,h]=mobileRatio(size).split("/").map(Number);return h/w;}
export const MOBILE_LAYOUT="tall-v46";
