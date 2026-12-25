import { useState } from "react";
import { Header, AppMode } from "./components/Header";
import { Footer } from "./components/Footer";
import { SmartPlantControl } from "./components/SmartPlantControl";
import { MaterialLab } from "./components/MaterialLab";

export function App() {
  const [mode, setMode] = useState<AppMode>("smart-plant");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header mode={mode} onModeChange={setMode} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {mode === "smart-plant" ? <SmartPlantControl /> : <MaterialLab />}
      </main>
      <Footer />
    </div>
  );
}

export default App;
