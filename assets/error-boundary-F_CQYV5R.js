import{r as i,j as t}from"./jsx-runtime-CAOzMBF_.js";import{a as g}from"./index-BbxIoQOQ.js";import{L as d}from"./components-BSBzMbYV.js";/**
 * @license lucide-react v0.456.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=e=>e.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase(),u=(...e)=>e.filter((r,o,s)=>!!r&&r.trim()!==""&&s.indexOf(r)===o).join(" ").trim();/**
 * @license lucide-react v0.456.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var f={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v0.456.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y=i.forwardRef(({color:e="currentColor",size:r=24,strokeWidth:o=2,absoluteStrokeWidth:s,className:n="",children:a,iconNode:c,...l},m)=>i.createElement("svg",{ref:m,...f,width:r,height:r,stroke:e,strokeWidth:s?Number(o)*24/Number(r):o,className:u("lucide",n),...l},[...c.map(([x,p])=>i.createElement(x,p)),...Array.isArray(a)?a:[a]]));/**
 * @license lucide-react v0.456.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k=(e,r)=>{const o=i.forwardRef(({className:s,...n},a)=>i.createElement(y,{ref:a,iconNode:r,className:u(`lucide-${h(e)}`,s),...n}));return o.displayName=`${e}`,o};/**
 * @license lucide-react v0.456.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w=k("Copy",[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]);function b(e){return typeof e=="object"&&e!==null&&"status"in e&&typeof e.status=="number"}function j(e){if(b(e))try{const{status:r,body:{error:{name:o="Unknown error",message:s="Unknown error",stack:n=""}={}}={}}=e;return{status:r,name:o,message:s,stack:n}}catch{return{name:e.name||"Unknown error",message:e.message||"Unknown error",stack:e.stack||""}}return e instanceof Error?{name:e.name,message:e.message,stack:e.stack??""}:{name:"Unknown error",message:"Unknown error",stack:""}}function C(){const[e,r]=i.useState(!1),o=g(),{status:s,name:n,message:a,stack:c}=j(o);console.log("error-boundary",s,n,a,c);const l=()=>{const m=`${s?`${s}: `:""}${n}
    ${a}
    ${c?`
`+c:""}`;navigator.clipboard.writeText(m),r(!0),setTimeout(()=>r(!1),2e3)};return t.jsxs("div",{className:"p-8 max-w-[600px] mx-auto font-system text-gray-800 text-center bg-white rounded-lg",children:[t.jsx("h1",{className:"text-2xl font-bold",children:"Oops!"}),t.jsx("p",{className:"text-lg",children:"Sorry, an unexpected error has occurred."}),t.jsxs("p",{className:"mt-2 mb-4 text-lg",children:["Go back"," ",t.jsx(d,{className:"underline",to:"https://websim.com",children:"Home"})," ","or"," ",t.jsx(d,{className:"underline",to:"https://discord.gg/websim",children:"visit Discord"})]}),t.jsxs(t.Fragment,{children:[t.jsxs("div",{className:"relative",children:[t.jsxs("code",{className:"block p-2 rounded bg-gray-800 text-gray-200 text-left",children:[s?`${s}: `:"",a,c&&t.jsxs("pre",{className:"overflow-auto",children:[t.jsx("div",{className:"border-t border-gray-600 my-2"}),c]})]}),t.jsx("button",{onClick:l,className:"absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-200",title:"Copy error message",children:t.jsx(w,{size:16})})]}),e&&t.jsx("p",{className:"text-sm text-gray-600 mt-2",children:"Error copied to clipboard"})]})]})}function $(){return t.jsx(C,{})}export{w as C,$ as D,k as c};
