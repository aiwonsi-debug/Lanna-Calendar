import React from "react"
import ReactDOM from "react-dom/client"
import ElderApp from "./elder/ElderApp"

// Entry เฉพาะฉบับผู้สูงอายุ (สาขา elder-ui)
// ไม่ลงทะเบียน service worker และไม่โหลด index.css ของดีไซน์เดิม
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ElderApp />
  </React.StrictMode>
)
