import { catalogRequest } from '../lib/remote-catalog.js';
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');res.status(405).json({error:'Method not allowed'});return}
 try{const requestUrl=new URL(req.url,'https://zeoz.example');const data=await catalogRequest(requestUrl.searchParams);
  res.setHeader('Cache-Control',data.failed?.length?'no-store':'public, s-maxage=300, stale-while-revalidate=120');res.status(200).json(data);
 }catch(error){res.setHeader('Cache-Control','no-store');res.status(error.status||502).json({error:error.status===400?error.message:'Catalog provider unavailable. Try again shortly.'});}
}
