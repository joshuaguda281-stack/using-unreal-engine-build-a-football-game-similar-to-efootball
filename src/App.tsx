import { useState } from "react";
import { MainMenu } from "./components/MainMenu";
import { MatchSetup } from "./components/MatchSetup";
import { GameView } from "./components/GameView";
import type { MatchOptions } from "./game/types";

type Screen = "menu" | "setup" | "match";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [sound, setSound] = useState(true);
  const [options, setOptions] = useState<MatchOptions | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  const startMatch = (matchOptions: MatchOptions) => {
    setOptions({ ...matchOptions, sound });
    setMatchKey((value) => value + 1);
    setScreen("match");
  };

  return (
    <>
      {screen === "menu" && (
        <MainMenu
          sound={sound}
          onToggleSound={() => setSound((value) => !value)}
          onPlay={() => setScreen("setup")}
        />
      )}
      {screen === "setup" && (
        <MatchSetup
          sound={sound}
          onToggleSound={() => setSound((value) => !value)}
          onBack={() => setScreen("menu")}
          onStart={startMatch}
        />
      )}
      {screen === "match" && options && (
        <GameView
          key={matchKey}
          options={options}
          sound={sound}
          onToggleSound={() => setSound((value) => !value)}
          onRestart={() => setMatchKey((value) => value + 1)}
          onExit={() => setScreen("menu")}
        />
      )}
    </>
  );
}
