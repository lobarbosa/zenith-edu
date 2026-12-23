/* Medição de campanhas da landing page e da página de conversa: tags, aceite de cookies, origem da visita e eventos.
   Compartilhado por /lp/index.html e /lp/conversa.html. MEDIÇÃO DE CAMPANHAS
        Preencha os IDs abaixo. Enquanto estiverem vazios, nada é carregado e nenhum aviso de cookies aparece.
        Os pixels só carregam no domínio de produção (tshapedexecutive.com.br e www): em prévias da Vercel e em localhost nada é carregado. */
var TSE_TAGS = {
  meta_pixel: '1331312622454839',            // ID do Pixel do Meta, só números
  linkedin_partner: '10230010',      // Partner ID da Insight Tag do LinkedIn
  google_tag: 'G-4C1QLG72FQ',            // ID da tag do Google: G-XXXX (GA4) ou AW-XXXX (Google Ads)
  google_ads_conversao: '',  // opcional: rótulo de conversão do Google Ads, AW-XXXX/YYYY, para o clique no Diagnostic
  linkedin_conversao: ''     // opcional: ID da conversão do LinkedIn para o clique no Diagnostic
};
(function(){
  // Só no domínio de produção: a Vercel serve a mesma página em endereços de prévia e, com o aceite de cookies,
  // eles mandavam visitas de teste para o pixel real (o Meta recebeu 14 eventos de um .vercel.app em 19/12)
  var C=TSE_TAGS,PROD=['tshapedexecutive.com.br','www.tshapedexecutive.com.br'].indexOf(location.hostname)>-1;
  var has=PROD&&(C.meta_pixel||C.linkedin_partner||C.google_tag),on=false,lead=false,fila=[],KEY='tse_consent';
  function js(src){var e=document.createElement('script');e.async=true;e.src=src;document.head.appendChild(e)}
  function envia(n,p){
    p=p||{};
    // cta_conversa é o mesmo clique quando o agente de qualificação está ligado: o CTA deixa de abrir o login
    var cta=n==='cta_diagnostic'||n==='cta_conversa';
    // Key events do GA4 que revelam o desfecho da qualificação: não vão ao pixel (regra de desfecho, ARCHITECTURE §47).
    var soGA=n==='qualify_lead'||n==='close_convert_lead';
    if(window.gtag){gtag('event',n,p);if(cta&&C.google_ads_conversao)gtag('event','conversion',{send_to:C.google_ads_conversao})}
    if(window.fbq&&!soGA){
      if(n==='view_proximo_passo')fbq('track','ViewContent',{content_name:'Proximo passo'});
      else{
        fbq('trackCustom',n,p);
        // Lead é o evento padrão do clique no CTA, uma vez por visita: a segunda vez seria o mesmo interesse contado de novo
        if(cta&&!lead){lead=true;fbq('track','Lead',p)}
      }
    }
    if(cta&&C.linkedin_conversao&&window.lintrk)lintrk('track',{conversion_id:+C.linkedin_conversao});
  }
  function track(n,p){if(!has)return;if(on)envia(n,p);else fila.push([n,p])}
  window.tseTrack=track;
  function carrega(){
    if(on||!has)return;on=true;guarda();
    if(C.google_tag){js('https://www.googletagmanager.com/gtag/js?id='+C.google_tag);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',C.google_tag)}
    if(C.meta_pixel){(function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)})(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',C.meta_pixel);fbq('track','PageView')}
    if(C.linkedin_partner){window._linkedin_partner_id=C.linkedin_partner;(window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[]).push(C.linkedin_partner);if(!window.lintrk){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}js('https://snap.licdn.com/li.lms-analytics/insight.min.js')}
    fila.forEach(function(x){envia(x[0],x[1])});fila=[];
  }

  // 1. origem da visita. A primeira origem (first) é guardada uma vez e não muda por 180 dias;
  //    a última (last) acompanha cada chegada com UTM. As duas seguem no link do Diagnostic
  //    (ft_* e lt_*), junto das UTMs e IDs de clique (fbclid, gclid, li_fat_id) da própria URL.
  //    Guardar no navegador depende do aceite de cookies; sem aceite, vale só a visita atual.
  var qs=location.search.replace(/^\?/,''),OK='tse_origem';
  function par(n){var m=new RegExp('(?:^|&)'+n+'=([^&]*)').exec(qs);if(!m)return '';try{return decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){return ''}}
  function toque(){var s=par('utm_source');if(!s)return null;return{source:s,medium:par('utm_medium'),campaign:par('utm_campaign'),content:par('utm_content'),term:par('utm_term'),at:new Date().toISOString()}}
  function salva(){try{var o=JSON.parse(localStorage.getItem(OK)||'null');if(o&&o.exp>Date.now())return o}catch(e){}return null}
  var agora=toque(),antes=salva(),origem={first:(antes&&antes.first)||null,last:agora||(antes&&antes.last)||null};
  if(!origem.first&&agora){origem.first={source:agora.source,medium:agora.medium,campaign:agora.campaign,content:agora.content,term:agora.term,at:agora.at,referrer:document.referrer||'',landing:location.origin+location.pathname}}
  function guarda(){if(!origem.first)return;try{localStorage.setItem(OK,JSON.stringify({first:origem.first,last:origem.last,exp:(antes&&antes.exp)||Date.now()+180*864e5}))}catch(e){}}
  function monta(p,t){var o=[];if(!t)return o;['source','medium','campaign','content','term','at'].forEach(function(k){if(t[k])o.push(p+k+'='+encodeURIComponent(t[k]))});return o}
  var extra=monta('ft_',origem.first).concat(monta('lt_',origem.last));
  if(origem.first&&origem.first.referrer)extra.push('ft_ref='+encodeURIComponent(origem.first.referrer));
  if(origem.first&&origem.first.landing)extra.push('ft_lp='+encodeURIComponent(origem.first.landing));
  var leva=(qs?[qs]:[]).concat(extra).join('&');
  [].forEach.call(document.querySelectorAll('a[href^="https://app.tshapedexecutive.com.br"]'),function(a){
    if(leva)a.href+=(a.href.indexOf('?')<0?'?':'&')+leva;
  });
  if(!has)return;

  // 2. consentimento: os pixels só carregam depois do aceite
  var c=null;try{c=localStorage.getItem(KEY)}catch(e){}
  if(c==='sim')carrega();
  else if(c!=='nao'){
    var b=document.createElement('div');
    b.className='tse-cookies';b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookies de medição');
    b.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:200;max-width:560px;margin:0 auto;background:#17181A;border:1px solid #2A2A26;padding:18px 20px;font:14px/1.5 "Helvetica Neue",Arial,sans-serif;color:#F4F4F0;display:flex;gap:14px;align-items:center;flex-wrap:wrap;box-shadow:0 20px 50px rgba(0,0,0,.7)';
    b.innerHTML='<span style="flex:1 1 260px">Usamos cookies para medir o desempenho desta página e das nossas campanhas.</span><button type="button" data-c="nao" style="padding:10px 14px;border:1px solid #2A2A26;color:#F4F4F0">Recusar</button><button type="button" data-c="sim" style="padding:10px 16px;background:#CDDA7E;color:#0E0E0E;font-weight:700">Aceitar</button>';
    b.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;try{localStorage.setItem(KEY,t.dataset.c)}catch(x){}b.remove();if(t.dataset.c==='sim')carrega()});
    document.body.appendChild(b);
  }

  // 3. eventos
  function pos(el){return el.closest('.nav')?'menu':el.closest('.hero')?'hero':el.closest('.mcta')?'barra_celular':el.closest('#proximo')?'proximo_passo':el.closest('.end')?'fechamento':'outro'}
  document.addEventListener('click',function(e){
    var a=e.target.closest('a,button,summary');if(!a)return;
    var h=a.getAttribute('href')||'';
    if(h.indexOf('app.tshapedexecutive.com.br')>-1)track('cta_diagnostic',{posicao:pos(a)});
    else if(h==='#proximo')track('cta_ir_para_proximo_passo',{posicao:pos(a)});
    else if(h==='#leitura')track('cta_desenhe_seu_t',{posicao:pos(a)});
    else if(h.indexOf('instagram.com')>-1)track('clique_instagram');
    else if(a.classList.contains('pil'))track('interacao_pilares');
    else if(a.classList.contains('stp')||a.closest('.met-nav'))track('interacao_metodo');
    else if(a.closest('.wtabs'))track('interacao_portal',{tela:a.textContent});
    else if(a.tagName==='SUMMARY')track('faq_aberta',{pergunta:a.textContent});
  });
  var usouT=false;
  [].forEach.call(document.querySelectorAll('.rt'),function(r){
    function f(){if(usouT)return;usouT=true;track('desenhou_o_t')}
    r.addEventListener('input',f);r.addEventListener('click',function(e){if(e.target.closest('.tk button'))f()});
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);
      track('viu_secao',{secao:e.target.id});if(e.target.id==='proximo')track('view_proximo_passo')})},{threshold:.25});
    ['curvas','pilares','metodo','portal','quem','leitura','proximo'].forEach(function(id){var el=document.getElementById(id);if(el)io.observe(el)});
  }
  var marcos={50:false,90:false};
  addEventListener('scroll',function(){var h=document.documentElement,p=(h.scrollTop||document.body.scrollTop)/(h.scrollHeight-h.clientHeight)*100;
    [50,90].forEach(function(m){if(p>=m&&!marcos[m]){marcos[m]=true;track('rolagem',{percentual:m})}})},{passive:true});
  setTimeout(function(){track('engajou_30s')},30000);
})();
