import{r as a,j as o}from"./jsx-runtime-CAOzMBF_.js";import{k as j,d as p,a_ as E,aS as m,K as P,N as y,a$ as b,b0 as x,b1 as v,b2 as I}from"./site-D_YztV5q.js";import{u as O,n as T,O as R}from"./index-BbxIoQOQ.js";import{D as H}from"./error-boundary-F_CQYV5R.js";import{j as C,_ as k,k as M,S as N,M as L,l as A}from"./components-BSBzMbYV.js";import{a as G}from"./index-B0GgxVZS.js";import"./types-YUyFZkoO.js";import"./preload-helper-D7HrI6pR.js";import"./QueryClientProvider-CLcG6Tiz.js";import"./play._user._slug-CKJrlpZw.js";import"./button-nLqz0oX0.js";/**
 * @remix-run/react v2.17.1
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */let g="positions";function D({getKey:e,...t}){let{isSpaMode:r}=C(),s=O(),i=T();G({getKey:e,storageKey:g});let d=a.useMemo(()=>{if(!e)return null;let n=e(s,i);return n!==s.key?n:null},[]);if(r)return null;let u=((n,f)=>{if(!window.history.state||!window.history.state.key){let c=Math.random().toString(32).slice(2);window.history.replaceState({key:c},"")}try{let l=JSON.parse(sessionStorage.getItem(n)||"{}")[f||window.history.state.key];typeof l=="number"&&window.scrollTo(0,l)}catch(c){console.error(c),sessionStorage.removeItem(n)}}).toString();return a.createElement("script",k({},t,{suppressHydrationWarning:!0,dangerouslySetInnerHTML:{__html:`(${u})(${JSON.stringify(g)}, ${JSON.stringify(d)})`}}))}const $="$project_id",V="$projectOwnerId",Y="$isOwnerOfProject",J=a.memo(function(){var n,f;const t=O(),r=a.useRef(""),s=j(),{user:i}=p(),d=((f=(n=s.project)==null?void 0:n.created_by)==null?void 0:f.id)===(i==null?void 0:i.id),u=E();return a.useEffect(()=>{var c,l,h,_,w,S;u||r.current!==t.pathname&&(r.current=t.pathname,m.__loaded||console.error("Posthog not loaded but trying to capture pageview, fix this!"),m.capture("$pageview",{project_id:(c=s.project)==null?void 0:c.id,project_owner_id:(h=(l=s.project)==null?void 0:l.created_by)==null?void 0:h.id,is_owner_of_project:d,[$]:(_=s.project)==null?void 0:_.id,[V]:(S=(w=s.project)==null?void 0:w.created_by)==null?void 0:S.id,[Y]:d}))},[t.pathname,u,d,s.project]),null}),F=typeof window<"u"?a.useLayoutEffect:a.useEffect;function W(){const{env:e,authUser:t}=p();F(()=>{if(typeof window>"u")return;const s=["/@LuckyPoker1/rotaluclctegrow-a-garden-pets-weight-calculatorpa"].some(i=>window.location.pathname.startsWith(i));m.init(e.POSTHOG_KEY,{api_host:e.POSTHOG_API_HOST,ui_host:e.POSTHOG_UI_HOST,...t!=null&&t.id?{bootstrap:{distinctID:t.id}}:{},capture_pageview:!1,disable_session_recording:!s,session_recording:{maskAllInputs:!1,maskInputOptions:{password:!0},recordCrossOriginIframes:!0}})},[e.POSTHOG_KEY,e.POSTHOG_API_HOST,e.POSTHOG_UI_HOST,t==null?void 0:t.id]),a.useEffect(()=>{typeof window>"u"||t!=null&&t.email&&m.identify(t.id,{$email:t.email})},[t])}function K(){const{authUser:e}=p(),t=a.useRef(!1);a.useEffect(()=>{t.current||e&&(t.current=!0,(async()=>{try{const r=await P().ref("GET /auth/validate-session").fetch();if(r.ok){const s=r.body;s.valid?console.log("Session validated successfully"):(console.log("Session validation failed:",s.reason),s.reason==="user_banned"?y.error("Your account has been suspended."):y.error("Your session has expired. Please sign in again."),await B())}else console.error("Session validation failed with HTTP error:",r.status)}catch(r){console.warn("Session validation error:",r)}})())},[e])}async function B(){const e=document.createElement("form");e.method="POST",e.action="/auth/logout",e.style.display="none",document.body.appendChild(e),setTimeout(()=>{e.submit()},1e3)}const ae=()=>!1;function ne({children:e}){const t=b();x(t);const r=v();return o.jsxs("html",{lang:"en",className:r?"dark":"",children:[o.jsxs("head",{children:[o.jsx("meta",{charSet:"utf-8"}),o.jsx("meta",{name:"viewport",content:"width=device-width, initial-scale=1 viewport-fit=cover"}),o.jsx("meta",{name:"theme-color",content:r?"#09090b":"white"}),o.jsx(L,{}),o.jsx(A,{})]}),o.jsx(I,{asChild:!0,children:o.jsx("body",{children:e})})]})}const ie=()=>[{rel:"manifest",href:"/manifest.json"}],ce=()=>[{title:"websim.com"},{themeColor:"#f3f4f6"}];function de(){W(),K();const e=M("root");return o.jsxs(o.Fragment,{children:[o.jsx(R,{}),o.jsx(J,{}),o.jsx(D,{}),o.jsx("script",{dangerouslySetInnerHTML:{__html:`
Object.assign(window, ${JSON.stringify({ENV:e.env,ORIGINS:e.origins})});

// Force reload in a way that breaks CDN and browser cache if version doesn't match up.
(async () => {
  try {
    const res = await fetch('/infoz', {
      cache: 'no-store',
    });
    const data = await res.json();
    if (!data.commit_sha) {
      console.error('No commit_sha found');
      return;
    }
    if (!window.ENV.CF_PAGES_COMMIT_SHA) {
      // Probably development.
      return;
    }
    if (data.commit_sha !== window.ENV.CF_PAGES_COMMIT_SHA) {
      console.error('Version mismatch', data.commit_sha, window.ENV.CF_PAGES_COMMIT_SHA);
      const url = new URL(window.location.href);
      if (url.searchParams.get('_v') === data.commit_sha) {
        console.log('Version mismatch, but already set', url.searchParams.get('_v'));
        return;
      }
      url.searchParams.set('_v', data.commit_sha);
      url.searchParams.set('_t', Date.now().toString());
      window.location.href = url.toString();
    }
  } catch (e) {
    // Silently fail - don't disrupt user experience if version check fails
  }
})();

        `}}),o.jsx(N,{})]})}const le=H;export{le as ErrorBoundary,ne as Layout,de as default,ie as links,ce as meta,ae as shouldRevalidate};
