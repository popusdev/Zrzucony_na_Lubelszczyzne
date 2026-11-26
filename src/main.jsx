import React from "react";
import { createRoot } from "react-dom/client";
import Gra from "./Gra";
import "./style.css";

// React montuje grę w elemencie #root z pliku index.html.
const root = createRoot(document.getElementById("root"));
root.render(<Gra />);
