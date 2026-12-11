import { Game } from "./core/game";
import "./theme/theme.css";
import { bindControls } from "./ui/controls";
import { renderTable } from "./ui/table";

const root = document.getElementById("app");
if (!root) throw new Error("Elemento #app não encontrado");

const game = new Game();
renderTable(root, game);
bindControls(root, game);
