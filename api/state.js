import {load,pub} from './_store.js';
export default async(req,res)=>{res.setHeader('Cache-Control','no-store');res.json(pub(await load()))};
