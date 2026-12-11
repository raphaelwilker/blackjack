import { Game } from "./core/game";
import "./theme/theme.css";
import { renderTable } from "./ui/table";

const root = document.getElementById("app");
if (!root) throw new Error("Elemento #app não encontrado");
renderTable(root, new Game());
