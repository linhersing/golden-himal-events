// Validate link syntax only. No URL is fetched, embedded, or certified reachable.
export function validPerformanceLink(value){
 if(typeof value!=='string'||value.length>2048||!value.startsWith('https://')||/[\s\u0000-\u001f\u007f]/.test(value))return false;
 try{
  const u=new URL(value),host=u.hostname.toLowerCase();
  if(u.protocol!=='https:'||u.username||u.password||u.port)return false;
  if(!host.includes('.')||host.startsWith('[')||/^\d+\.\d+\.\d+\.\d+$/.test(host))return false;
  if(/\.(localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(host))return false;
  return host.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part));
 }catch{return false}
}

// Apply to new entries. Historical links can still be opened by staff.
export function validVideoEntryLink(value){
 if(!validPerformanceLink(value))return false;
 const {hostname,pathname,searchParams}=new URL(value);
 const host=hostname.toLowerCase();
 const path=pathname.replace(/\/+$/,'');
 const domain=name=>host===name||host.endsWith('.'+name);
 if(domain('youtube.com')){
  return (path==='/watch'&&!!searchParams.get('v'))||/^\/(shorts|live|embed|v)\/[\w-]+$/.test(path);
 }
 if(host==='youtu.be')return /^\/[\w-]+$/.test(path);
 if(host==='drive.google.com')return /^\/file\/(?:u\/\d+\/)?d\/[\w-]+(?:\/view|\/preview)?$/.test(path)||(path==='/open'&&!!searchParams.get('id'));
 if(domain('instagram.com'))return /^\/(?:p|reel|reels|tv|share\/(?:reel|p))\/[\w-]+$/.test(path);
 if(domain('tiktok.com')&&(!path||/^\/@[^/]+$/.test(path)))return false;
 if((domain('facebook.com')||domain('vimeo.com'))&&!path)return false;
 return true;
}
