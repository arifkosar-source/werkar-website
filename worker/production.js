import panel from './index.js';

export default {
  scheduled:panel.scheduled,
  async fetch(request,env,ctx){
    const url=new URL(request.url);
    if(env.AUTH_PROVIDER!=='google'||!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET||
       env.GOOGLE_REDIRECT_URI!==url.origin+'/auth/google/callback'){
      return new Response('Management sign-in unavailable',{status:503,headers:{'cache-control':'no-store'}});
    }
    if(url.pathname==='/')return Response.redirect(url.origin+'/management?lang=en',302);
    if(/^\/api\/(admin\/)?inquiries(\/|$)/.test(url.pathname))return new Response(null,{status:404});
    if(!/^\/(?:supplier-publication(?:\.html|\/)?$|management(?:\.html|\/)?$|api\/|auth\/google\/|js\/[\w.-]+$|images\/[\w-]+\/[\w.-]+$|project-catalog\.css$)/.test(url.pathname)){
      return new Response(null,{status:404});
    }
    return panel.fetch(request,env,ctx);
  }
};
