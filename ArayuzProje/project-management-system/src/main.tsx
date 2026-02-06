import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import router from "./router";
import "./index.css";

// 👇 geçici debug satırı
console.log("Loaded ROUTER:", router);
console.log(
  "Defined routes:",
  router.routes?.map((r) => ({
    path: r.path,
    children: r.children?.map((c) => c.path),
  }))
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
