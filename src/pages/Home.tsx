import { SkyHero } from '../components/SkyHero';
import { Intro } from '../components/Intro';
import { SelectedWork } from '../components/SelectedWork';
import { CreativeCanvas } from '../components/CreativeCanvas';
import { DeskTeasers } from '../components/DeskTeasers';
import { useDocTitle } from '../hooks/useDocTitle';

export default function Home({ ready, onTone }: { ready: boolean; onTone: (dark: boolean) => void }) {
  useDocTitle();
  return (
    <main id="main">
      <SkyHero ready={ready} onTone={onTone} />
      <Intro />
      <SelectedWork />
      <CreativeCanvas />
      <DeskTeasers />
    </main>
  );
}
