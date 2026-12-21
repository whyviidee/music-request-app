// Gera o QR final: node make-qr.mjs https://O-ENDERECO-DA-VERCEL
import fs from 'node:fs';
const url=process.argv[2]; if(!url){console.error('uso: node make-qr.mjs <url>');process.exit(1)}
const r=await fetch('https://api.qrserver.com/v1/create-qr-code/?size=900x900&margin=20&data='+encodeURIComponent(url));
fs.writeFileSync('qr.png',Buffer.from(await r.arrayBuffer()));
console.log('qr.png ->',url);
