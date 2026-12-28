const origin='https://goldenhimalpalace.com';
const read=async (path)=>{
 const response=await fetch(origin+path,{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error(path+' HTTP '+response.status);
 return response.text();
};
const [member,ready]=await Promise.all([read('/member.html'),read('/api/staging/e2e-readiness')]);
const {resources}=JSON.parse(ready);
const message=['version='+member.includes('simple.js?v=20261228b'),
 'schema='+resources?.supplementUploadSchemaReady,'upload='+resources?.supplementDirectUploadReady].join(' ');
console.log('::notice::'+message);
