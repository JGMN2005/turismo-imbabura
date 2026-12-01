import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuración mínima de Vite: solo activa el soporte para React (JSX).
export default defineConfig({
  plugins: [react()],
});
