import type { ThemeConfig } from "@/lib/theme";
export function Scene({
  scene,
  phase,
}: {
  scene: ThemeConfig["background"]["scene"];
  phase: number;
}) {
  return (
    <div
      aria-hidden
      className={"scene landscape " + scene.variant + " phase" + phase}
    >
      {scene.showClouds && <div className="mist" />}
      {scene.showStars && <div className="stars" />}
    </div>
  );
}
